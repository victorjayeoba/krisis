import { createPublicClient, hexToString, http, parseAbi, type Address, type Hex } from "viem";
import { xLayer } from "viem/chains";
import { features, reasons, verdictOf, type Report } from "./report.ts";

/** The live Krisis deployment on X Layer mainnet (chain 196). */
export const MAINNET = {
  rpc: "https://rpc.xlayer.tech",
  guard: "0xa66f9DbCb28695Dd786c384a16C39544311a4210",
  processor: "0xa0DFB9fCC31637CC4e6867D549b59B9236eB36Fc",
  hub: "0xe61A9C7213a6Aa616C246a2B569e555B417b25ee",
  alertInbox: "0x0000000000000000000000c4c046ad646b58f91953da968a5783d73b97515cbd",
} as const;

const guardAbi = parseAbi([
  "struct Trade { bool bought; bool sold; uint16 buyTaxBps; uint16 sellTaxBps; }",
  "struct Report { uint32 staticBits; uint32 codeSize; Trade trade; bool noPool; bool modelRisky; bool modelScam; bool deployerMarked; bool risky; bool scam; address owner; address creator; address router; }",
  "function check(address token) returns (Report)",
  "function isMarked(address deployer) view returns (bool)",
]);
const hubAbi = parseAbi([
  "event Sent(bytes32 indexed to, address indexed from, bytes32 indexed ref, uint256 inboxIndex, uint256 outboxIndex, bytes payload)",
  "function inboxCount(bytes32 to) view returns (uint256)",
  "function inboxPage(bytes32 to, uint256 start, uint256 n) view returns ((address from, uint56 blockNumber, uint40 timestamp, bytes32 digest)[])",
]);

export type Verdict = {
  token: Address;
  verdict: "clear" | "risky" | "scam";
  reasons: string[];
  features: string[];
  report: Report;
};
export type Alert = { index: bigint; block: bigint; tx: Hex; subject: string; body: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The public RPC rate-limits bursts, so back off and retry. */
async function retry<T>(fn: () => Promise<T>, tries = 5): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= tries - 1) throw e;
      await sleep(600 * 2 ** i);
    }
  }
}

/** TapeSend payloads start with a 4-byte TAP-10 header, then JSON. */
function readPayload(payload: Hex) {
  try {
    const json = JSON.parse(hexToString(`0x${payload.slice(10)}`));
    return { subject: String(json.subject ?? ""), body: String(json.body ?? "") };
  } catch {
    return { subject: "Unreadable message", body: payload };
  }
}

/** Read-only Krisis client: no key, nothing is signed or sent. */
export function krisis(rpc: string = MAINNET.rpc) {
  const client = createPublicClient({ chain: xLayer, transport: http(rpc) });
  return {
    /** Runs the full check (code scan, test trade, the four circuits) as a free eth_call. */
    async check(token: Address): Promise<Verdict> {
      const { result } = await retry(() =>
        client.simulateContract({
          address: MAINNET.guard,
          abi: guardAbi,
          functionName: "check",
          args: [token],
        }),
      );
      const report = result as Report;
      return {
        token,
        verdict: verdictOf(report),
        reasons: reasons(report),
        features: features(report),
        report,
      };
    },

    /** True once C3 has marked this deployer, so their next token starts flagged. */
    isMarked: (deployer: Address) =>
      retry(() =>
        client.readContract({
          address: MAINNET.guard,
          abi: guardAbi,
          functionName: "isMarked",
          args: [deployer],
        }),
      ),

    /** The latest scam alerts the guard posted through TapeSend, newest first. */
    async alerts(limit = 5): Promise<Alert[]> {
      const to = MAINNET.alertInbox;
      const count = await retry(() =>
        client.readContract({
          address: MAINNET.hub,
          abi: hubAbi,
          functionName: "inboxCount",
          args: [to],
        }),
      );
      const start = count > BigInt(limit) ? count - BigInt(limit) : 0n;
      const page = await retry(() =>
        client.readContract({
          address: MAINNET.hub,
          abi: hubAbi,
          functionName: "inboxPage",
          args: [to, start, count - start],
        }),
      );
      const out: Alert[] = [];
      for (const block of [...new Set(page.map((m) => BigInt(m.blockNumber)))].reverse()) {
        const logs = await retry(() =>
          client.getContractEvents({
            address: MAINNET.hub,
            abi: hubAbi,
            eventName: "Sent",
            args: { to },
            fromBlock: block,
            toBlock: block,
          }),
        );
        for (const l of logs.reverse())
          out.push({
            index: l.args.inboxIndex!,
            block: l.blockNumber,
            tx: l.transactionHash,
            ...readPayload(l.args.payload!),
          });
      }
      return out.slice(0, limit);
    },
  };
}
