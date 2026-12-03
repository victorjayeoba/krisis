import { describe, expect, it } from "vitest";
import { Builder } from "../src/builder.ts";
import { compile, forward, type Bnn } from "../src/bnn.ts";
import { beat } from "../src/tap02.ts";

const bits = (v: number, n: number) => Array.from({ length: n }, (_, i) => (v >> i) & 1);

function rng(seed: number) {
  return () => (seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32;
}

function randomNet(r: () => number, sizes: number[]): Bnn {
  const layers = sizes.slice(1).map((out, k) => ({
    weights: Array.from({ length: out }, () =>
      Array.from({ length: sizes[k] }, () => (r() < 0.25 ? 0 : r() < 0.5 ? 1 : -1) as 1 | 0 | -1),
    ),
    thresholds: Array.from({ length: out }, () => Math.floor(r() * (sizes[k] + 2))),
  }));
  return { inputs: sizes[0], layers };
}

describe("neuron building block", () => {
  it("popcount >= k matches for every 10-bit input and every k", () => {
    for (let k = 0; k <= 11; k++) {
      const b = new Builder(10);
      const n = b.finish([b.geConst(b.popcount(bits(0, 10).map((_, i) => b.input(i))), k)]);
      for (let v = 0; v < 1024; v++) {
        const x = bits(v, 10);
        const want = Number(x.reduce((s, t) => s + t, 0) >= k);
        expect(beat(n, x).outputs).toEqual([want]);
      }
    }
  });
});

describe("compiled network", () => {
  it("matches forward() exhaustively on a 10-input net", () => {
    const net = randomNet(rng(1), [10, 4, 2]);
    const n = compile(net);
    for (let v = 0; v < 1024; v++)
      expect(beat(n, bits(v, 10)).outputs).toEqual(forward(net, bits(v, 10)));
  });

  it("matches forward() on random inputs for the 32-8-2 target net", () => {
    const r = rng(7);
    const net = randomNet(r, [32, 8, 2]);
    const n = compile(net);
    for (let t = 0; t < 5000; t++) {
      const x = Array.from({ length: 32 }, () => (r() < 0.5 ? 1 : 0));
      expect(beat(n, x).outputs).toEqual(forward(net, x));
    }
    console.log(`32-8-2 net: ${n.gates.length} gates`);
  });
});
