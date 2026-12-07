import {
  BUCKETS,
  C4_INPUTS,
  DETECTOR_INPUTS,
  STATIC_BITS,
  buckets,
} from "@krisis/sdk/src/layout.ts";
import { toHex, type Address } from "viem";
import { client, deployment, processorAbi } from "./chain";
import { krisisGuardAbi } from "./generated/abi";

export type Report = {
  staticBits: number;
  codeSize: number;
  trade: { bought: boolean; sold: boolean; buyTaxBps: number; sellTaxBps: number };
  noPool: boolean;
  modelRisky: boolean;
  modelScam: boolean;
  deployerMarked: boolean;
  risky: boolean;
  scam: boolean;
  owner: Address;
  creator: Address;
  router: Address;
};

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

export const FEATURE_TEXT: Record<(typeof STATIC_BITS)[number], string> = {
  mint: "The owner can mint new tokens",
  blacklist: "It can block wallets from moving tokens",
  fee: "The owner can change the fees",
  trading: "The owner can switch trading on or off",
  limits: "It has max wallet or max transaction limits",
  pause: "It can be paused",
  exclude: "Some wallets are excluded from fees or limits",
  renounce: "It has a renounce function",
  owner: "It has an owner role",
  reflection: "It uses reflection rewards",
  drain: "The owner can pull tokens or OKB out of it",
  permit: "It supports gasless approvals",
  delegatecall: "It uses delegatecall",
  selfdestruct: "It contains selfdestruct",
  origin: "It checks tx.origin",
  create: "It can deploy other contracts",
  callcode: "It uses callcode",
  ownerLive: "The owner is still set",
};

export function verdictOf(r: Report) {
  return r.scam ? "scam" : r.risky ? "risky" : "clear";
}

/** Plain reasons, strongest first. */
export function reasons(r: Report): string[] {
  const out: string[] = [];
  const pct = (bps: number) => `${(Number(bps) / 100).toFixed(1)}%`;
  if (!r.noPool && r.trade.bought && !r.trade.sold)
    out.push("We bought it in a test trade but could not sell it back.");
  if (!r.noPool && !r.trade.bought) out.push("A test buy failed.");
  if (r.deployerMarked) out.push("Its deployer already launched a token Krisis flagged as a scam.");
  if (r.trade.sellTaxBps >= 1500) out.push(`Selling costs ${pct(r.trade.sellTaxBps)} in tax.`);
  if (r.trade.buyTaxBps >= 1500) out.push(`Buying costs ${pct(r.trade.buyTaxBps)} in tax.`);
  if (r.modelScam) out.push("The detector model matched its code to known scam tokens.");
  else if (r.modelRisky) out.push("The detector model found code patterns common in risky tokens.");
  if (r.noPool) out.push("There is no OKB pool, so we could not test a trade.");
  if (!out.length && !r.noPool) out.push("A test buy and sell both went through with normal tax.");
  return out;
}

export function features(r: Report) {
  return STATIC_BITS.filter((_, i) => (r.staticBits >> i) & 1).map((k) => FEATURE_TEXT[k]);
}
