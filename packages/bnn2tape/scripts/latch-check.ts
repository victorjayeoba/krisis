// Gate 1: a sticky "deployer mark" latch (C3) on the real processor via step().
// q' = flag OR q. Output = q' so the mark shows in the same beat it is set.
import {
  createTestClient,
  createPublicClient,
  createWalletClient,
  http,
  parseAbi,
  toHex,
  type Hex,
} from "viem";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import { Builder } from "../src/builder.ts";
import { beat, encode, pack, unpack, type Netlist } from "../src/tap02.ts";

const RPC = "http://127.0.0.1:8545";
const cpu: Hex = "0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355";

// Latch reads old state; its d input is the gate computed after it (forward reference is allowed for LATCH).
const b = new Builder(1);
b.gates.push({ op: "latch", d: 0 });
const q = 2 + 1;
const next = b.or(b.input(0), q);
(b.gates[0] as { op: "latch"; d: number }).d = next;
const nl: Netlist = b.finish([next]);

const P = parseAbi([
  "function TAPEOUT_FEE() view returns (uint256)",
  "function tapeout(bytes nl, uint32 nIn, uint32 nOut) payable returns (uint256)",
  "function transistors() view returns (address)",
  "function step(uint256 id, bytes state, bytes inputs) view returns (bytes, bytes)",
]);
const T = parseAbi([
  "function mint(uint256 id, uint256 amount) payable",
  "function mintPrice() view returns (uint256)",
  "function protocolFee() view returns (uint256)",
]);

const test = createTestClient({ mode: "anvil", transport: http(RPC) });
const pub = createPublicClient({ transport: http(RPC) });
const account = privateKeyToAccount(generatePrivateKey());
const chain = {
  id: 196,
  name: "fork",
  nativeCurrency: { name: "OKB", symbol: "OKB", decimals: 18 },
  rpcUrls: { default: { http: [RPC] } },
};
const wallet = createWalletClient({ account, transport: http(RPC), chain });
await test.setBalance({ address: account.address, value: 10n ** 21n });

const tr = await pub.readContract({ address: cpu, abi: P, functionName: "transistors" });
const nands = nl.gates.filter((g) => g.op === "nand").length;
const price = await pub.readContract({ address: tr, abi: T, functionName: "mintPrice" });
const pfee = await pub.readContract({ address: tr, abi: T, functionName: "protocolFee" });
for (const [id, n] of [
  [0n, nands],
  [1n, 1],
] as const) {
  const h = await wallet.writeContract({
    address: tr,
    abi: T,
    functionName: "mint",
    args: [id, BigInt(n)],
    value: BigInt(n) * price + pfee,
  });
  await pub.waitForTransactionReceipt({ hash: h });
}
const h = await wallet.writeContract({
  address: cpu,
  abi: P,
  functionName: "tapeout",
  args: [toHex(encode(nl)), 1, 1],
  value: await pub.readContract({ address: cpu, abi: P, functionName: "TAPEOUT_FEE" }),
});
const rc = await pub.waitForTransactionReceipt({ hash: h });
const id = BigInt(
  rc.logs.find((l) => l.address.toLowerCase() === cpu.toLowerCase() && l.topics.length === 3)!
    .topics[1]!,
);
console.log(`latch circuit ${id}: ${nands} NAND + 1 LATCH, tapeout ${rc.status}`);

let chainState: Hex = "0x00";
let local: number[] = [0];
for (const flag of [0, 0, 1, 0, 0]) {
  const [ns, out] = await pub.readContract({
    address: cpu,
    abi: P,
    functionName: "step",
    args: [id, chainState, toHex(pack([flag]))],
  });
  const l = beat(nl, [flag], local);
  const o = unpack(Uint8Array.from(Buffer.from(out.slice(2), "hex")), 1)[0];
  console.log(`flag ${flag} -> marked ${o} (local ${l.outputs[0]})`);
  if (o !== l.outputs[0]) process.exit(1);
  chainState = ns;
  local = l.state;
}
