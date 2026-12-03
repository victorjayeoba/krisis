import { Builder } from "bnn2tape/src/builder.ts";

// C4 Verdict. Model opinion + deployer mark + hard trade rules -> [risky, scam].
export const C4_INPUTS = [
  "modelRisky",
  "modelScam",
  "deployerMarked",
  "noPool",
  "bought",
  "sold",
  "buyTax>=15%",
  "buyTax>=50%",
  "sellTax>=15%",
  "sellTax>=50%",
] as const;

type In = Record<(typeof C4_INPUTS)[number], number>;

// Software reference. A pool exists but the sim could not sell what it bought, or a tax is
// extreme: that is a scam whatever the model says.
export function verdict(i: In): [risky: number, scam: number] {
  const pool = !i.noPool;
  const trapped = pool && i.bought && !i.sold;
  const extremeTax = pool && (i["buyTax>=50%"] || i["sellTax>=50%"]);
  const scam = i.modelScam || i.deployerMarked || trapped || extremeTax;
  const highTax = pool && (i["buyTax>=15%"] || i["sellTax>=15%"]);
  const cannotBuy = pool && !i.bought;
  const risky = scam || i.modelRisky || highTax || cannotBuy;
  return [Number(!!risky), Number(!!scam)];
}

export function buildC4() {
  const b = new Builder(C4_INPUTS.length);
  const s = Object.fromEntries(C4_INPUTS.map((n, k) => [n, b.input(k)])) as In;
  const pool = b.not(s.noPool);
  const trapped = b.and(pool, b.and(s.bought, b.not(s.sold)));
  const extremeTax = b.and(pool, b.or(s["buyTax>=50%"], s["sellTax>=50%"]));
  const scam = b.or(b.or(s.modelScam, s.deployerMarked), b.or(trapped, extremeTax));
  const highTax = b.and(pool, b.or(s["buyTax>=15%"], s["sellTax>=15%"]));
  const cannotBuy = b.and(pool, b.not(s.bought));
  const risky = b.or(b.or(scam, s.modelRisky), b.or(highTax, cannotBuy));
  return b.finish([risky, scam]);
}
