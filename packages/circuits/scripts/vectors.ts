// features.json -> ml/data/vectors.json using the same layout code the circuits are tested against.
// Split is a stable hash of the token address: 80% train, 20% test.
import { readFileSync, writeFileSync } from "node:fs";
import { keccak256 } from "viem";
import { detectorInputs } from "@tripwire/sdk/src/layout.ts";

const root = new URL("../../../", import.meta.url).pathname;
const rows: {
  token: `0x${string}`;
  chain: string;
  label: number;
  type: string;
  staticBits: number;
  codeSize: number;
}[] = JSON.parse(readFileSync(`${root}ml/data/features.json`, "utf8"));

const vectors = rows.map((r) => ({
  token: r.token,
  chain: r.chain,
  type: r.type,
  x: detectorInputs(r.staticBits, r.codeSize),
  risky: r.label,
  scam: r.label,
  split: parseInt(keccak256(r.token).slice(2, 6), 16) % 5 === 0 ? "test" : "train",
}));
writeFileSync(`${root}ml/data/vectors.json`, JSON.stringify(vectors));
const count = (s: string, l: number) => vectors.filter((v) => v.split === s && v.scam === l).length;
console.log(
  `train: ${count("train", 1)} scam / ${count("train", 0)} safe, test: ${count("test", 1)} scam / ${count("test", 0)} safe`,
);
