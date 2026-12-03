import { Builder } from "bnn2tape/src/builder.ts";
import { BUCKETS, RAW_WIDTH, type Raw } from "@tripwire/sdk/src/layout.ts";

// C1 Feature Encoder: raw values (LSB-first, widths from RAW_WIDTH, in that key order) -> bucket bits.
export const RAW_KEYS = Object.keys(RAW_WIDTH) as (keyof Raw)[];
export const C1_INPUTS = RAW_KEYS.reduce((n, k) => n + RAW_WIDTH[k], 0);

export function buildC1() {
  const b = new Builder(C1_INPUTS);
  const fields: Record<string, number[]> = {};
  let at = 0;
  for (const k of RAW_KEYS) {
    fields[k] = Array.from({ length: RAW_WIDTH[k] }, (_, i) => b.input(at + i));
    at += RAW_WIDTH[k];
  }
  return b.finish(BUCKETS.map((bk) => b.geConst(fields[bk.raw], bk.min)));
}

export function c1Inputs(raw: Raw): number[] {
  return RAW_KEYS.flatMap((k) => {
    const v = Math.min(raw[k], 2 ** RAW_WIDTH[k] - 1);
    return Array.from({ length: RAW_WIDTH[k] }, (_, i) => (v >> i) & 1);
  });
}
