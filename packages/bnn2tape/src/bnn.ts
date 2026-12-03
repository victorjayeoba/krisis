import { Builder } from "./builder.ts";
import type { Netlist } from "./tap02.ts";

// weights[j][i] is +1, 0 or -1; neuron j fires when matches(x, w_j) >= thresholds[j],
// where a match is x_i == 1 for w = +1, or x_i == 0 for w = -1. A 0 weight ignores the input.
export interface Layer {
  weights: (1 | 0 | -1)[][];
  thresholds: number[];
}

export interface Bnn {
  inputs: number;
  layers: Layer[];
}

export function forward(net: Bnn, x: number[]): number[] {
  return net.layers.reduce(
    (a, l) =>
      l.weights.map((w, j) =>
        Number(
          w.reduce((n, wi, i) => n + Number(wi !== 0 && (wi === 1) === (a[i] === 1)), 0) >=
            l.thresholds[j],
        ),
      ),
    x,
  );
}

export function compile(net: Bnn): Netlist {
  const b = new Builder(net.inputs);
  let sig = Array.from({ length: net.inputs }, (_, i) => b.input(i));
  for (const l of net.layers) {
    sig = l.weights.map((w, j) =>
      b.geConst(
        b.popcount(w.flatMap((wi, i) => (wi === 0 ? [] : [wi === 1 ? sig[i] : b.not(sig[i])]))),
        l.thresholds[j],
      ),
    );
  }
  return b.finish(sig);
}
