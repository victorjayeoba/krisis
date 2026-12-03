// TAP-02 netlist: signal 0 = const 0, 1 = const 1, 2..2+nIn-1 = inputs,
// then one signal per gate in order. Outputs are the last nOut signals.
// NAND record: 0x00 a(u24) b(u24). LATCH record: 0x01 d(u24).

export type Gate = { op: "nand"; a: number; b: number } | { op: "latch"; d: number };

export interface Netlist {
  nIn: number;
  nOut: number;
  gates: Gate[];
}

export function encode(n: Netlist): Uint8Array {
  const out: number[] = [];
  const u24 = (s: number) => out.push((s >> 16) & 0xff, (s >> 8) & 0xff, s & 0xff);
  for (const g of n.gates) {
    if (g.op === "nand") {
      out.push(0x00);
      u24(g.a);
      u24(g.b);
    } else {
      out.push(0x01);
      u24(g.d);
    }
  }
  return Uint8Array.from(out);
}

export function stateSize(n: Netlist): number {
  return n.gates.filter((g) => g.op === "latch").length;
}

// One beat: latches read old state, then all latches load their d input.
export function beat(
  n: Netlist,
  inputs: number[],
  state: number[] = [],
): { outputs: number[]; state: number[] } {
  const s = [0, 1, ...inputs];
  const latchDs: number[] = [];
  let k = 0;
  for (const g of n.gates) {
    if (g.op === "nand") s.push(1 - (s[g.a] & s[g.b]));
    else {
      s.push(state[k++] ?? 0);
      latchDs.push(g.d);
    }
  }
  return { outputs: s.slice(s.length - n.nOut), state: latchDs.map((d) => s[d]) };
}

// LSB-first bit packing, as the processor reads inputs and writes outputs.
export function pack(bits: number[]): Uint8Array {
  const out = new Uint8Array(Math.max(1, (bits.length + 7) >> 3));
  bits.forEach((v, i) => {
    if (v) out[i >> 3] |= 1 << (i & 7);
  });
  return out;
}

export function unpack(data: Uint8Array, n: number): number[] {
  return Array.from({ length: n }, (_, i) =>
    i >> 3 < data.length ? (data[i >> 3] >> (i & 7)) & 1 : 0,
  );
}
