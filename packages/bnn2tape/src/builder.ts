import type { Gate, Netlist } from "./tap02.ts";

export const ZERO = 0;
export const ONE = 1;

// Builds a NAND netlist. Signals are numbers; constants are folded so no gate
// is spent on a known value.
export class Builder {
  gates: Gate[] = [];
  private memo = new Map<string, number>();

  constructor(readonly nIn: number) {}

  input(i: number): number {
    return 2 + i;
  }

  private emit(g: Gate): number {
    this.gates.push(g);
    return 1 + this.nIn + this.gates.length;
  }

  nand(a: number, b: number): number {
    if (a === ZERO || b === ZERO) return ONE;
    if (a === ONE) return this.not(b);
    if (b === ONE) return this.not(a);
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    const hit = this.memo.get(key);
    if (hit !== undefined) return hit;
    const s = this.emit({ op: "nand", a, b });
    this.memo.set(key, s);
    return s;
  }

  not(a: number): number {
    if (a === ZERO) return ONE;
    if (a === ONE) return ZERO;
    const key = `${a},${a}`;
    const hit = this.memo.get(key);
    if (hit !== undefined) return hit;
    const s = this.emit({ op: "nand", a, b: a });
    this.memo.set(key, s);
    return s;
  }

  and(a: number, b: number): number {
    if (a === ZERO || b === ZERO) return ZERO;
    if (a === ONE) return b;
    if (b === ONE) return a;
    return this.not(this.nand(a, b));
  }

  or(a: number, b: number): number {
    if (a === ONE || b === ONE) return ONE;
    if (a === ZERO) return b;
    if (b === ZERO) return a;
    return this.nand(this.not(a), this.not(b));
  }

  xor(a: number, b: number): number {
    if (a === ZERO) return b;
    if (b === ZERO) return a;
    if (a === ONE) return this.not(b);
    if (b === ONE) return this.not(a);
    const n = this.nand(a, b);
    return this.nand(this.nand(a, n), this.nand(b, n));
  }

  // 9-NAND full adder, shared intermediate gives carry for free.
  fullAdd(a: number, b: number, c: number): [sum: number, carry: number] {
    const n1 = this.nand(a, b);
    const ab = this.nand(this.nand(a, n1), this.nand(b, n1));
    const n2 = this.nand(ab, c);
    const sum = this.nand(this.nand(ab, n2), this.nand(c, n2));
    return [sum, this.nand(n1, n2)];
  }

  // Sum of bits as a little-endian binary number (Wallace-style column reduction).
  popcount(bits: number[]): number[] {
    let cols: number[][] = [bits.filter((b) => b !== ZERO)];
    for (let w = 0; w < cols.length; w++) {
      while (cols[w].length > 1) {
        const col = cols[w];
        if (!cols[w + 1]) cols.push([]);
        if (col.length >= 3) {
          const [s, c] = this.fullAdd(col.pop()!, col.pop()!, col.pop()!);
          col.unshift(s);
          cols[w + 1].push(c);
        } else {
          const [a, b] = [col.pop()!, col.pop()!];
          col.unshift(this.xor(a, b));
          cols[w + 1].push(this.and(a, b));
        }
      }
    }
    return cols.map((c) => c[0] ?? ZERO);
  }

  // x >= k for a little-endian binary x and a constant k.
  geConst(x: number[], k: number): number {
    if (k <= 0) return ONE;
    if (k >= 2 ** x.length) return ZERO;
    // Scan from LSB: ge_i = (x_i > k_i) or (x_i == k_i and ge_{i-1}), with ge_{-1} = 1.
    let ge = ONE;
    for (let i = 0; i < x.length; i++) {
      const ki = (k >> i) & 1;
      ge = ki ? this.and(x[i], ge) : this.or(x[i], ge);
    }
    return ge;
  }

  // Outputs must be the last signals, so copy each through a double NOT.
  finish(outs: number[]): Netlist {
    const tail = outs.map((o) => this.not(o));
    for (const t of tail) this.emit({ op: "nand", a: t, b: t });
    return { nIn: this.nIn, nOut: outs.length, gates: this.gates };
  }
}
