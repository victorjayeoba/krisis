import { describe, expect, it } from "vitest";
import { beat } from "bnn2tape/src/tap02.ts";
import { buckets } from "@tripwire/sdk/src/layout.ts";
import { buildC1, c1Inputs } from "../src/c1.ts";

describe("C1 encoder", () => {
  const c1 = buildC1();

  it("matches the software buckets on every edge value", () => {
    const edges = [
      0, 1, 499, 500, 501, 1499, 1500, 4095, 4096, 4999, 5000, 8191, 8192, 10000, 16383, 16384,
      65535, 99999,
    ];
    for (const codeSize of edges)
      for (const tax of edges) {
        const raw = { codeSize, buyTaxBps: tax, sellTaxBps: 10000 - Math.min(tax, 10000) };
        const want = buckets(raw);
        expect(beat(c1, c1Inputs(raw)).outputs).toEqual(want);
      }
    console.log(`C1: ${c1.gates.length} gates`);
  });
});
