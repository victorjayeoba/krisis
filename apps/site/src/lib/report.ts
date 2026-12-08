import {
  BUCKETS,
  C4_INPUTS,
  DETECTOR_INPUTS,
  STATIC_BITS,
  buckets,
} from "@krisis/sdk/src/layout.ts";
import { toHex, type Address } from "viem";
import type { Report } from "@krisis/sdk/src/report.ts";
import { client, deployment, processorAbi } from "./chain";
import { krisisGuardAbi } from "./generated/abi";

export { FEATURE_TEXT, features, reasons, verdictOf, type Report } from "@krisis/sdk/src/report.ts";

export type Pin = { label: string; on: boolean; value?: string };

export async function runCheck(token: Address, creator?: Address, nonce?: bigint): Promise<Report> {
  const { result } =
    creator && nonce !== undefined
      ? await client.simulateContract({
          address: deployment.guard,
          abi: krisisGuardAbi,
          functionName: "checkWithCreator",
          args: [token, creator, nonce],
        })
      : await client.simulateContract({
          address: deployment.guard,
          abi: krisisGuardAbi,
          functionName: "check",
          args: [token],
        });
  return result;
}

const bit = (v: boolean | number) => Boolean(v);

export function raw(r: Report) {
  return {
    codeSize: r.codeSize,
    buyTaxBps: Number(r.trade.buyTaxBps),
    sellTaxBps: Number(r.trade.sellTaxBps),
  };
}

/** The exact bits each circuit reads and writes for this report, in pin order. */
export function circuitPins(r: Report) {
  const c1Out = buckets(raw(r));
  const c4In = [
    r.modelRisky,
    r.modelScam,
    r.deployerMarked,
    r.noPool,
    r.trade.bought,
    r.trade.sold,
    c1Out[4],
    c1Out[5],
    c1Out[7],
    c1Out[8],
  ];
  const c2In = [...STATIC_BITS.map((_, i) => (r.staticBits >> i) & 1), ...c1Out.slice(0, 3)];
  const r_ = raw(r);
  return {
    c1: {
      inputs: [
        { label: "codeSize", on: r_.codeSize > 0, value: String(r_.codeSize) },
        { label: "buyTaxBps", on: r_.buyTaxBps > 0, value: String(r_.buyTaxBps) },
        { label: "sellTaxBps", on: r_.sellTaxBps > 0, value: String(r_.sellTaxBps) },
      ],
      outputs: BUCKETS.map((b, i) => ({ label: b.name, on: bit(c1Out[i]) })),
      inputBits:
        (Math.min(r_.codeSize, 0xffff) | (Math.min(r_.buyTaxBps, 0x3fff) << 16)) +
        Math.min(r_.sellTaxBps, 0x3fff) * 2 ** 30,
    },
    c2: {
      inputs: DETECTOR_INPUTS.map((l, i) => ({ label: l, on: bit(c2In[i]) })),
      outputs: [
        { label: "caution", on: r.modelRisky },
        { label: "scam", on: r.modelScam },
      ],
      inputBits: c2In.reduce((a, b, i) => a + b * 2 ** i, 0),
    },
    c3: {
      inputs: [{ label: "flag", on: false }],
      outputs: [{ label: "marked", on: r.deployerMarked }],
    },
    c4: {
      inputs: C4_INPUTS.map((l, i) => ({ label: l, on: bit(c4In[i]) })),
      outputs: [
        { label: "caution", on: r.risky },
        { label: "scam", on: r.scam },
      ],
      inputBits: c4In.reduce((a: number, b, i) => a + (b ? 2 ** i : 0), 0),
    },
  };
}

/** TAP-02 packing, LSB first, matching KrisisGuard._pack. */
export function pack(bits: number, n: number) {
  const bytes = new Uint8Array(Math.ceil(n / 8));
  for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(bits / 2 ** (8 * i)) & 0xff;
  return toHex(bytes);
}

/** Re-runs C1, C2 and C4 straight on the processor with this report's inputs. */
export async function replay(r: Report) {
  const p = circuitPins(r);
  const run = (id: number, bits: number, n: number) =>
    client.readContract({
      address: deployment.processor,
      abi: processorAbi,
      functionName: "eval",
      args: [BigInt(id), pack(bits, n)],
    });
  const [c1, c2, c4] = await Promise.all([
    run(deployment.c1, p.c1.inputBits, 44),
    run(deployment.c2, p.c2.inputBits, 21),
    run(deployment.c4, p.c4.inputBits, 10),
  ]);
  return { c1, c2, c4 };
}
