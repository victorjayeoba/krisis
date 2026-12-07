# Gate 3: circuits taped out, guard deployed (fork)

Verdict: passed on a local X Layer fork. The full deploy runs, and the deployed guard answers correctly. Mainnet is one command away and waits on Victor's keystore and OK.

## What runs where

| Piece | Where | Size |
| --- | --- | --- |
| C1 encoder (raw numbers to buckets) | TapeOut circuit | 44 in, 9 out, 175 NAND |
| C2 detector (trained ternary net) | TapeOut circuit | 21 in, 2 out, 1,389 NAND |
| C3 deployer mark (sticky latch) | TapeOut circuit, run with `step` | 1 in, 1 out, 5 NAND + 1 LATCH |
| C4 verdict (model + trade rules) | TapeOut circuit | 10 in, 2 out, 40 NAND |
| FeatureExtractor, TradeSim | Solidity, gathers facts only | |
| KrisisGuard | Solidity: `check`, `flag`, `safeSwap`, `setDetector` | |

Solidity never decides. Every verdict bit comes out of a circuit on the OrderGuard processor.

## End-to-end results (real processor, real pools, fork)

| Case | Result |
| --- | --- |
| Honeypot (buy works, sell blocked) | SCAM |
| 30% sell tax | RISKY, measured 2,997 bps |
| USDT0 | clean |
| Flagged deployer launches a clean token | SCAM, via the C3 latch |
| `flag` on a clean token | reverts `NotScam` |
| `safeSwap` into a honeypot | reverts `Blocked` |
| `safeSwap` into USDT0 | user gets USDT0, guard keeps nothing |
| Non-owner `setDetector` | reverts `NotOwner` |

One `check` costs about 9.1M gas (about 0.0002 OKB at 0.02 gwei). Reading a verdict with `eth_call` is free.

## Deploy rehearsal

`contracts/script/Deploy.s.sol` ran on an anvil fork of X Layer from an empty address:

- Minted 1,609 NAND + 1 LATCH, taped out C1 to C4 (got ids 31 to 34 on that fork).
- Deployed TradeSim, FeatureExtractor, KrisisGuard. Funded TradeSim with 0.002 WOKB.
- Total spent: **0.1696 OKB** (0.1675 circuits, 0.002 float, 0.0001 gas).
- Calling the deployed guard on USDT0 returned clean, Potato router.

Safety rails in the script: mainnet chain only, a `MAX_OKB` spend cap (default 0.25), a balance check, and signing only through a Foundry keystore.

## Mainnet steps (Victor runs these)

1. Import your deploy wallet into an encrypted keystore. It asks for the key and a password. Never paste the key into chat.

```bash
cast wallet import tripwire-deployer --interactive
```

2. Dry run. Spends nothing, prints the cost.

```bash
cd contracts && forge script script/Deploy.s.sol --rpc-url xlayer --account tripwire-deployer
```

3. Real deploy. Needs about 0.17 OKB on the wallet.

```bash
cd contracts && MAX_OKB=200000000000000000 forge script script/Deploy.s.sol --rpc-url xlayer --account tripwire-deployer --broadcast --slow
```

Addresses and circuit ids land in `contracts/deployments/196.json`.

## Known limits

- The deploy wallet must be a plain EOA. A wallet with an EIP-7702 delegation (some smart wallets) can reject the ERC-1155 transistor mint. The anvil test key hit exactly this on X Layer.
- `flag` marks the token's `owner()`, not the true creator. Renounced tokens escape the mark.
- `safeSwap` only routes through v2 venues (Potato, UniV2). V3-only tokens get a verdict but no swap.
- Model limits from Gate 2 still apply: 2020 to 2022 Ethereum training data, 12 of 136 safe test tokens called scam.

## Next (Gate 4)

Model market for `setDetector`, TapeSend alerts, DeWEB frontend, then live testing on fresh X Layer launches.
