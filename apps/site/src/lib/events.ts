import { hexToString, type Address, type Hex } from "viem";
import { client, deployment, HUB, hubAbi, scanBack } from "./chain";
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

export async function decisions(): Promise<Decision[]> {
  const flagged = new Set<string>();
  const found = await scanBack(async (fromBlock, toBlock) => {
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
  });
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

export async function alerts(): Promise<Alert[]> {
  const found = await scanBack((fromBlock, toBlock) =>
    client.getContractEvents({
      address: HUB,
      abi: hubAbi,
      eventName: "Sent",
      args: { to: deployment.alertInbox },
      fromBlock,
      toBlock,
    }),
  );
  return found.map((l) => ({
    ...readPayload(l.args.payload!),
    index: l.args.inboxIndex!,
    block: l.blockNumber,
    tx: l.transactionHash,
  }));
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
