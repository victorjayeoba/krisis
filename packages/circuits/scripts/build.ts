// Builds the four Tripwire circuits and writes contracts/circuits/<name>.hex + manifest.json
// for the Foundry deploy script and tests.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { compile, type Bnn } from "bnn2tape/src/bnn.ts";
import { encode, type Netlist } from "bnn2tape/src/tap02.ts";
import { buildC1 } from "../src/c1.ts";
import { buildC3 } from "../src/c3.ts";
import { buildC4 } from "../src/c4.ts";

const root = new URL("../../../", import.meta.url).pathname;
const dir = `${root}contracts/circuits`;
mkdirSync(dir, { recursive: true });

const detector: Bnn = JSON.parse(readFileSync(`${root}ml/weights.json`, "utf8"));
const circuits: Record<string, Netlist> = {
  c1: buildC1(),
  c2: compile(detector),
  c3: buildC3(),
  c4: buildC4(),
};

const manifest: Record<string, { nIn: number; nOut: number; nands: number; latches: number }> = {};
for (const [name, nl] of Object.entries(circuits)) {
  writeFileSync(`${dir}/${name}.hex`, Buffer.from(encode(nl)).toString("hex"));
  manifest[name] = {
    nIn: nl.nIn,
    nOut: nl.nOut,
    nands: nl.gates.filter((g) => g.op === "nand").length,
    latches: nl.gates.filter((g) => g.op === "latch").length,
  };
}
writeFileSync(`${dir}/manifest.json`, JSON.stringify(manifest, null, 2) + "\n");
console.log(manifest);
