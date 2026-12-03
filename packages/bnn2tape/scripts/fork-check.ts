// Gate 1 check on a local anvil fork of X Layer: mint transistors, tape out a
// compiled BNN, run eval on the real processor, compare with forward(), measure gas.
// Usage: tsx scripts/fork-check.ts [processor] [inputs] [hidden] [vectors] [weights.json preds.json]
import {
  createTestClient,
  createPublicClient,
  createWalletClient,
  http,
  parseAbi,
  formatEther,
  toHex,
  encodeFunctionData,
  type Hex,
} from "viem";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import { readFileSync } from "node:fs";
import { compile, forward, type Bnn } from "../src/bnn.ts";
import { encode, pack, unpack } from "../src/tap02.ts";

const RPC = "http://127.0.0.1:8545";
const [
  proc = "0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355",
  nInS = "32",
  nHidS = "8",
  nVecS = "50",
  weightsPath,
  predsPath,
] = process.argv.slice(2);
const cpu = proc as Hex;

const P = parseAbi([
  "function TAPEOUT_FEE() view returns (uint256)",
  "function tapeout(bytes nl, uint32 nIn, uint32 nOut) payable returns (uint256)",
  "function nextId() view returns (uint256)",
  "function transistors() view returns (address)",
  "function circuitInfo(uint256) view returns (uint32, uint32, uint32, uint32)",
  "function eval(uint256 id, bytes inputs) view returns (bytes)",
]);
const T = parseAbi([
  "function mint(uint256 id, uint256 amount) payable",
  "function mintPrice() view returns (uint256)",
  "function protocolFee() view returns (uint256)",
]);

let seed = 7;
const r = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32;
const sizes = [Number(nInS), Number(nHidS), 2];
const net: Bnn = {
  inputs: sizes[0],
  layers: sizes.slice(1).map((out, k) => ({
    weights: Array.from({ length: out }, () =>
      Array.from({ length: sizes[k] }, () => (r() < 0.5 ? 1 : -1) as 1 | -1),
    ),
    thresholds: Array.from({ length: out }, () => Math.floor(sizes[k] / 2 + (r() - 0.5) * 4)),
  })),
};
const trained: Bnn | undefined = weightsPath
  ? JSON.parse(readFileSync(weightsPath, "utf8"))
  : undefined;
const preds: { x: number[]; out: number[] }[] = predsPath
  ? JSON.parse(readFileSync(predsPath, "utf8"))
  : [];
if (trained) {
  Object.assign(net, trained);
  sizes[0] = trained.inputs;
}
const nl = compile(net);
const gates = nl.gates.length;

const test = createTestClient({ mode: "anvil", transport: http(RPC) });
const pub = createPublicClient({ transport: http(RPC) });
const account = privateKeyToAccount(generatePrivateKey());
const wallet = createWalletClient({
  account,
  transport: http(RPC),
  chain: {
    id: 196,
    name: "xlayer-fork",
    nativeCurrency: { name: "OKB", symbol: "OKB", decimals: 18 },
    rpcUrls: { default: { http: [RPC] } },
  },
});
await test.setBalance({ address: account.address, value: 10n ** 21n });

const tr = await pub.readContract({ address: cpu, abi: P, functionName: "transistors" });
const [price, pfee, tfee] = await Promise.all([
  pub.readContract({ address: tr, abi: T, functionName: "mintPrice" }),
  pub.readContract({ address: tr, abi: T, functionName: "protocolFee" }),
  pub.readContract({ address: cpu, abi: P, functionName: "TAPEOUT_FEE" }),
]);
console.log(`net ${sizes.join("-")}: ${gates} gates, ${encode(nl).length} bytes`);
console.log(
  `prices: transistor ${formatEther(price)}, protocol ${formatEther(pfee)}, tapeout ${formatEther(tfee)} OKB`,
);

// Which fee model does mint() use? Try per-call protocol fee first, then per-transistor.
const tries: [string, bigint][] = [
  ["n*price + protocolFee", BigInt(gates) * price + pfee],
  ["n*(price + protocolFee)", BigInt(gates) * (price + pfee)],
];
let mintModel = "";
let mintGas = 0n;
for (const [label, value] of tries) {
  try {
    const hash = await wallet.writeContract({
      address: tr,
      abi: T,
      functionName: "mint",
      args: [0n, BigInt(gates)],
      value,
    });
    const rc = await pub.waitForTransactionReceipt({ hash });
    if (rc.status !== "success") throw new Error("reverted");
    mintModel = `${label} = ${formatEther(value)} OKB`;
    mintGas = rc.gasUsed;
    break;
  } catch (e: any) {
    console.log(`mint with ${label}: ${String(e.shortMessage ?? e.message).split("\n")[0]}`);
  }
}
if (!mintModel) process.exit(1);
console.log(`mint ok: ${mintModel}, gas ${mintGas}`);

const hash = await wallet.writeContract({
  address: cpu,
  abi: P,
  functionName: "tapeout",
  args: [toHex(encode(nl)), sizes[0], 2],
  value: tfee,
});
const rc = await pub.waitForTransactionReceipt({ hash });
// nextId() is the last id, not the next one, so take the id from TapedOut(uint256 indexed id, ...)
const id = BigInt(
  rc.logs.find((l) => l.address.toLowerCase() === cpu.toLowerCase() && l.topics.length === 3)!
    .topics[1]!,
);
console.log(`tapeout ${rc.status}: circuit id ${id}, gas ${rc.gasUsed}`);
console.log(
  `circuitInfo`,
  await pub.readContract({ address: cpu, abi: P, functionName: "circuitInfo", args: [id] }),
);

let mismatches = 0;
let gasMax = 0n;
for (let t = 0; t < Number(nVecS); t++) {
  const x = preds.length
    ? preds[t % preds.length].x
    : Array.from({ length: sizes[0] }, () => (r() < 0.5 ? 1 : 0));
  const out = await pub.readContract({
    address: cpu,
    abi: P,
    functionName: "eval",
    args: [id, toHex(pack(x))],
  });
  const got = unpack(Uint8Array.from(Buffer.from(out.slice(2), "hex")), 2);
  if (got.join() !== forward(net, x).join()) mismatches++;
  if (t < 3) {
    const gas = await pub.estimateGas({
      account: account.address,
      to: cpu,
      data: encodeFunctionData({ abi: P, functionName: "eval", args: [id, toHex(pack(x))] }),
    });
    gasMax = gas > gasMax ? gas : gasMax;
  }
}
console.log(`eval: ${mismatches} mismatches over ${nVecS} vectors, gas per eval ~${gasMax}`);
