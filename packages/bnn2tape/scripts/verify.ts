// Parity check: compile weights.json and require the netlist to give the same outputs as
// the Python model on every recorded prediction. Usage: tsx scripts/verify.ts <weights.json> <preds.json>
import { readFileSync, writeFileSync } from "node:fs";
import { compile, forward, type Bnn } from "../src/bnn.ts";
import { beat, encode } from "../src/tap02.ts";

const [weightsPath, predsPath] = process.argv.slice(2);
const net: Bnn = JSON.parse(readFileSync(weightsPath, "utf8"));
const preds: { token: string; x: number[]; out: number[] }[] = JSON.parse(
  readFileSync(predsPath, "utf8"),
);
const nl = compile(net);

let bad = 0;
for (const p of preds) {
  const circuit = beat(nl, p.x).outputs.join();
  if (circuit !== p.out.join() || forward(net, p.x).join() !== p.out.join()) bad++;
}
const nnz = net.layers.flatMap((l) => l.weights.flat()).filter((w) => w !== 0).length;
console.log(`${nl.gates.length} gates, ${encode(nl).length} bytes, ${nnz} non-zero weights`);
console.log(`parity: ${preds.length - bad}/${preds.length} match`);
writeFileSync(weightsPath.replace(/\.json$/, ".tap.hex"), Buffer.from(encode(nl)).toString("hex"));
if (bad) process.exit(1);
