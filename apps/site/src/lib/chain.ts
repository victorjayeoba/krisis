import { createPublicClient, http, parseAbi, type Address, type Hex } from "viem";
import { xLayer } from "viem/chains";
import data from "./generated/data.json";

export const deployment = data.deployment as typeof data.deployment & {
  guard: Address;
  market: Address;
  processor: Address;
  alertInbox: Hex;
};
export const manifest = data.manifest;
export const modelTest = data.test;
export const testRows = data.testRows;

export const isFork = deployment.network === "fork";
export const rpcUrl =
  process.env.NEXT_PUBLIC_RPC ?? (isFork ? "http://127.0.0.1:8547" : "https://rpc.xlayer.tech");
export const chain = { ...xLayer, rpcUrls: { default: { http: [rpcUrl] } } };
export const client = createPublicClient({ chain, transport: http(rpcUrl, { batch: true }) });

export const HUB: Address = "0xe61A9C7213a6Aa616C246a2B569e555B417b25ee";
export const WOKB: Address = "0xe538905cf8410324e03A5A23C1c177a474D59b2b";
export const explorer = (kind: "address" | "tx", v: string) =>
  `https://web3.okx.com/explorer/x-layer/evm/${kind}/${v}`;

export const processorAbi = parseAbi([
  "function eval(uint256 id, bytes inputs) view returns (bytes)",
  "function step(uint256 id, bytes state, bytes inputs) view returns (bytes, bytes)",
]);
export const hubAbi = parseAbi([
  "event Sent(bytes32 indexed to, address indexed from, bytes32 indexed ref, uint256 inboxIndex, uint256 outboxIndex, bytes payload)",
  "function inboxCount(bytes32 to) view returns (uint256)",
  "function inboxPage(bytes32 to, uint256 start, uint256 n) view returns ((address from, uint56 blockNumber, uint40 timestamp, bytes32 digest)[])",
]);
export const erc20Abi = parseAbi([
  "function symbol() view returns (string)",
  "function name() view returns (string)",
  "function balanceOf(address) view returns (uint256)",
  "function allowance(address, address) view returns (uint256)",
  "function approve(address, uint256) returns (bool)",
  "function deposit() payable",
]);
export const routerAbi = parseAbi([
  "function getAmountsOut(uint256, address[]) view returns (uint256[])",
]);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The public RPC rate-limits bursts, so back off and retry instead of failing the page. */
export async function retry<T>(fn: () => Promise<T>, tries = 5): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= tries - 1) throw e;
      await sleep(600 * 2 ** i);
    }
  }
}

/** How far a log scan has got: it walks from `head` back down to the deploy block. */
export type ScanProgress = { scanned: bigint; total: bigint };

/** Scans back from the head in 100-block windows (the public RPC's getLogs limit) until it has
 *  `want` matches or reaches the deploy block. `onRound` gets the matches so far after every
 *  round, so a page can show rows before the scan ends.
 *  shortcut: client-side log scan, fine at hackathon volume; move to an indexer for real traffic. */
export async function scanBack<T>(
  fetch: (from: bigint, to: bigint) => Promise<T[]>,
  onRound?: (found: T[], progress: ScanProgress) => void,
  want = 30,
  maxWindows = 300,
): Promise<T[]> {
  const head = await client.getBlockNumber();
  const floor = BigInt(deployment.block);
  const total = head - floor + 1n;
  const found: T[] = [];
  let to = head;
  for (let w = 0; w < maxWindows && to >= floor && found.length < want; w += 5) {
    if (w > 0) await sleep(1000);
    const ranges: [bigint, bigint][] = [];
    // The public RPC allows 7 calls a second, counting each call inside a batch; each window is one call.
    for (let i = 0; i < 5 && to >= floor; i++) {
      const from = to - 99n > floor ? to - 99n : floor;
      ranges.push([from, to]);
      to = from - 1n;
    }
    const batches = await Promise.all(ranges.map(([f, t]) => retry(() => fetch(f, t))));
    for (const b of batches) found.push(...b.reverse());
    onRound?.([...found], { scanned: to >= floor ? head - to : total, total });
  }
  return found;
}
