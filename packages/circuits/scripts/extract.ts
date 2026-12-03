// Runs the real FeatureExtractor contract on a local fork for every labelled token and
// writes ml/data/features.json. Usage: tsx scripts/extract.ts <forkRpc> <chain>
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import {
  createPublicClient,
  createTestClient,
  createWalletClient,
  http,
  getAddress,
  type Hex,
} from "viem";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";

const [rpc = "http://127.0.0.1:8546", chain = "ethereum"] = process.argv.slice(2);
const root = new URL("../../../", import.meta.url).pathname;
const artifact = JSON.parse(
  readFileSync(`${root}contracts/out/FeatureExtractor.sol/FeatureExtractor.json`, "utf8"),
);
const out = `${root}ml/data/features.json`;

const csv = (file: string) =>
  readFileSync(`${root}ml/data/${file}`, "utf8")
    .replace(/^﻿/, "")
    .trim()
    .split("\n")
    .slice(1)
    .map((l) => l.split(","));
const labelled = new Map<string, { label: number; type: string }>();
for (const [t, , type] of csv("trapdoor_list.csv"))
  labelled.set(getAddress(t.trim()), { label: 1, type: type.trim() });
for (const [t] of csv("non_malicious_list.csv")) {
  const a = getAddress(t.trim());
  if (!labelled.has(a)) labelled.set(a, { label: 0, type: "safe" });
}

const chainDef = {
  id: 1,
  name: chain,
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [rpc] } },
};
const pub = createPublicClient({ transport: http(rpc, { timeout: 60_000, retryCount: 3 }) });
const account = privateKeyToAccount(generatePrivateKey());
await createTestClient({ mode: "anvil", transport: http(rpc) }).setBalance({
  address: account.address,
  value: 10n ** 20n,
});
const wallet = createWalletClient({ account, transport: http(rpc), chain: chainDef });
const hash = await wallet.deployContract({
  abi: artifact.abi,
  bytecode: artifact.bytecode.object as Hex,
});
const fx = (await pub.waitForTransactionReceipt({ hash })).contractAddress!;

type Row = {
  token: string;
  chain: string;
  label: number;
  type: string;
  staticBits: number;
  codeSize: number;
};
const done: Row[] = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : [];
const seen = new Set(done.filter((r) => r.chain === chain).map((r) => r.token));
const todo = [...labelled].filter(([t]) => !seen.has(t));
console.log(`${labelled.size} labelled, ${todo.length} to extract`);

let n = 0;
let failed = 0;
const worker = async () => {
  for (let job = todo.shift(); job; job = todo.shift()) {
    const [token, { label, type }] = job;
    try {
      const [bits, size] = (await pub.readContract({
        address: fx,
        abi: artifact.abi,
        functionName: "staticFeatures",
        args: [token],
      })) as [number, number];
      if (size > 0)
        done.push({ token, chain, label, type, staticBits: Number(bits), codeSize: Number(size) });
    } catch {
      failed++;
    }
    if (++n % 200 === 0) {
      writeFileSync(out, JSON.stringify(done));
      console.log(`${n} done, ${failed} failed`);
    }
  }
};
await Promise.all(Array.from({ length: 6 }, worker));
writeFileSync(out, JSON.stringify(done));
console.log(`finished: ${done.length} rows, ${failed} failed`);
