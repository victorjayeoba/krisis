import type { Address } from "viem";
import { STATIC_BITS } from "./layout.ts";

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
  if (r.codeSize === 0) return ["There is no contract at this address."];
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
