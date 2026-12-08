import { hexToString, type Address, type Hex } from "viem";
import { client, deployment, HUB, hubAbi, retry, scanBack, type ScanProgress } from "./chain";
import { modelMarketAbi, krisisGuardAbi } from "./generated/abi";

export type Decision = {
  token: Address;
  risky: boolean;
  scam: boolean;
  detectorId: bigint;
  block: bigint;
  tx: Hex;
  flagged: boolean;
};

type OnRows<T> = (rows: T[], progress?: ScanProgress) => void;

export async function decisions(onRows?: OnRows<Decision>): Promise<Decision[]> {
  const flagged = new Set<string>();
  type Log = Awaited<
    ReturnType<typeof client.getContractEvents<typeof krisisGuardAbi, "Decision">>
  >[number];
  const toRows = (found: Log[]) => {
    const seen = new Set<string>();
    return found
      .filter((l) => !seen.has(l.args.token!) && seen.add(l.args.token!))
      .map((l) => ({
        token: l.args.token!,
        risky: l.args.risky!,
        scam: l.args.scam!,
        detectorId: l.args.detectorId!,
        block: l.blockNumber,
        tx: l.transactionHash,
        flagged: flagged.has(l.args.token!.toLowerCase()),
      }));
  };
  const window = async (fromBlock: bigint, toBlock: bigint) => {
    const [d, f] = await Promise.all([
      client.getContractEvents({
        address: deployment.guard,
        abi: krisisGuardAbi,
        eventName: "Decision",
        fromBlock,
        toBlock,
      }),
      client.getContractEvents({
        address: deployment.guard,
        abi: krisisGuardAbi,
        eventName: "Flagged",
        fromBlock,
        toBlock,
      }),
    ]);
    f.forEach((l) => flagged.add(l.args.token!.toLowerCase()));
    return d;
  };
  // Every flag also posts an alert, so the alert blocks give the flagged rows in a few calls.
  // The full scan then fills in every other verdict.
  const quick: Log[] = [];
  for (const b of await inboxBlocks().catch(() => []))
    quick.push(...(await retry(() => window(b, b))));
  const merged = (found: Log[]) =>
    toRows([...found, ...quick].sort((a, b) => Number(b.blockNumber - a.blockNumber)));
  if (quick.length) onRows?.(merged([]));
  const found = await scanBack(window, onRows && ((f, p) => onRows(merged(f), p)));
  return merged(found);
}

/** The TapeSend hub indexes every message with its block, newest first here. */
async function inboxBlocks(last = 30n) {
  const to = deployment.alertInbox;
  const count = await client.readContract({
    address: HUB,
    abi: hubAbi,
    functionName: "inboxCount",
    args: [to],
  });
  const start = count > last ? count - last : 0n;
  const page = await client.readContract({
    address: HUB,
    abi: hubAbi,
    functionName: "inboxPage",
    args: [to, start, count - start],
  });
  return [...new Set(page.map((m) => BigInt(m.blockNumber)))].reverse();
}

export type Alert = { subject: string; body: string; index: bigint; block: bigint; tx: Hex };

/** TapeSend payloads start with a 4-byte TAP-10 header, then JSON. */
function readPayload(payload: Hex) {
  try {
    const json = JSON.parse(hexToString(`0x${payload.slice(10)}`));
    return { subject: String(json.subject ?? ""), body: String(json.body ?? "") };
  } catch {
    return { subject: "Unreadable message", body: payload };
  }
}

export async function alerts(onRows?: OnRows<Alert>): Promise<Alert[]> {
  type Log = Awaited<ReturnType<typeof client.getContractEvents<typeof hubAbi, "Sent">>>[number];
  const toRows = (found: Log[]) =>
    found.map((l) => ({
      ...readPayload(l.args.payload!),
      index: l.args.inboxIndex!,
      block: l.blockNumber,
      tx: l.transactionHash,
    }));
  const blocks = await inboxBlocks();
  const found: Log[] = [];
  for (const [i, b] of blocks.entries()) {
    const logs = await retry(() =>
      client.getContractEvents({
        address: HUB,
        abi: hubAbi,
        eventName: "Sent",
        args: { to: deployment.alertInbox },
        fromBlock: b,
        toBlock: b,
      }),
    );
    found.push(...logs.reverse());
    onRows?.(toRows(found), { scanned: BigInt(i + 1), total: BigInt(blocks.length) });
  }
  return toRows(found);
}

export type Entry = { id: bigint; author: Address; tested: number; score: number; done: boolean };

export async function market() {
  const read = <T>(functionName: string, args: unknown[] = []) =>
    client.readContract({
      address: deployment.market,
      abi: modelMarketAbi,
      functionName,
      args,
    } as never) as Promise<T>;
  const [championId, championScore, samples, count] = await Promise.all([
    read<bigint>("championId"),
    read<bigint>("championScore"),
    read<bigint>("sampleCount"),
    read<bigint>("submissionCount"),
  ]);
  const ids = await Promise.all(
    Array.from({ length: Number(count) }, (_, i) => read<bigint>("submitted", [BigInt(i)])),
  );
  const entries: Entry[] = await Promise.all(
    ids.map(async (id) => {
      const [author, next, score, done] = await read<[Address, number, number, boolean]>(
        "entries",
        [id],
      );
      return { id, author, tested: Number(next), score: Number(score), done };
    }),
  );
  return {
    championId,
    championScore: Number(championScore),
    samples: Number(samples),
    entries: entries.sort((a, b) => b.score - a.score),
  };
}
