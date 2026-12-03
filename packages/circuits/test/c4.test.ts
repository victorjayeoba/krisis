import { describe, expect, it } from "vitest";
import { beat } from "bnn2tape/src/tap02.ts";
import { buildC4, verdict, C4_INPUTS } from "../src/c4.ts";

describe("C4 verdict", () => {
  const c4 = buildC4();

  it("matches the reference on all 1024 inputs", () => {
    for (let v = 0; v < 1 << C4_INPUTS.length; v++) {
      const x = C4_INPUTS.map((_, i) => (v >> i) & 1);
      const named = Object.fromEntries(C4_INPUTS.map((n, i) => [n, x[i]])) as Parameters<
        typeof verdict
      >[0];
      expect(beat(c4, x).outputs).toEqual(verdict(named));
    }
    console.log(`C4: ${c4.gates.length} gates`);
  });

  it("a honeypot is a scam even when the model says safe", () => {
    const x = Object.fromEntries(C4_INPUTS.map((n) => [n, 0])) as Parameters<typeof verdict>[0];
    expect(verdict({ ...x, bought: 1, sold: 0 })).toEqual([1, 1]);
    expect(verdict({ ...x, bought: 1, sold: 1 })).toEqual([0, 0]);
  });
});
