// Detector (C2) inputs: what the token's code says. Bits 0..17 come straight from
// FeatureExtractor.staticFeatures (same order as FeatureBits in
// contracts/src/FeatureExtractor.sol); then code-size buckets from C1.
// Trade-simulation results do not go into the model: they are hard rules in C4,
// because historical scam pools are drained and cannot be simulated for training.

export const STATIC_BITS = [
  "mint",
  "blacklist",
  "fee",
  "trading",
  "limits",
  "pause",
  "exclude",
  "renounce",
  "owner",
  "reflection",
  "drain",
  "permit",
  "delegatecall",
  "selfdestruct",
  "origin",
  "create",
  "callcode",
  "ownerLive",
] as const;

// C1 outputs, in this order: raw value >= min.
export const BUCKETS = [
  { name: "code>=4k", raw: "codeSize", min: 4096 },
  { name: "code>=8k", raw: "codeSize", min: 8192 },
  { name: "code>=16k", raw: "codeSize", min: 16384 },
  { name: "buyTax>=5%", raw: "buyTaxBps", min: 500 },
  { name: "buyTax>=15%", raw: "buyTaxBps", min: 1500 },
  { name: "buyTax>=50%", raw: "buyTaxBps", min: 5000 },
  { name: "sellTax>=5%", raw: "sellTaxBps", min: 500 },
  { name: "sellTax>=15%", raw: "sellTaxBps", min: 1500 },
  { name: "sellTax>=50%", raw: "sellTaxBps", min: 5000 },
] as const;

export const CODE_BUCKETS = BUCKETS.filter((b) => b.raw === "codeSize");

export const RAW_WIDTH = { codeSize: 16, buyTaxBps: 14, sellTaxBps: 14 } as const;

export type Raw = { codeSize: number; buyTaxBps: number; sellTaxBps: number };

export const DETECTOR_INPUTS = [...STATIC_BITS, ...CODE_BUCKETS.map((b) => b.name)];

const clamp = (raw: Raw, k: keyof Raw) => Math.min(raw[k], 2 ** RAW_WIDTH[k] - 1);

// Software reference for C1. Must equal C1's outputs exactly (tested).
export function buckets(raw: Raw): number[] {
  return BUCKETS.map((b) => Number(clamp(raw, b.raw) >= b.min));
}

// Software reference for the detector's input vector.
export function detectorInputs(staticBits: number, codeSize: number): number[] {
  return [
    ...STATIC_BITS.map((_, i) => (staticBits >> i) & 1),
    ...buckets({ codeSize, buyTaxBps: 0, sellTaxBps: 0 }).slice(0, CODE_BUCKETS.length),
  ];
}

// C4 Verdict inputs, in bit order. C4 combines the model with hard trade rules.
export const C4_INPUTS = [
  "modelRisky",
  "modelScam",
  "deployerMarked",
  "noPool",
  "bought",
  "sold",
  "buyTax>=15%",
  "buyTax>=50%",
  "sellTax>=15%",
  "sellTax>=50%",
] as const;
