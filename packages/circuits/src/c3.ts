import { Builder } from "bnn2tape/src/builder.ts";

// C3 Deployer Mark: one LATCH per deployer state. q' = flag OR q; output q' so a mark shows
// in the same beat it is set. Read with flag = 0.
export function buildC3() {
  const b = new Builder(1);
  b.gates.push({ op: "latch", d: 0 });
  const q = 2 + 1;
  const next = b.or(b.input(0), q);
  (b.gates[0] as { op: "latch"; d: number }).d = next;
  return b.finish([next]);
}
