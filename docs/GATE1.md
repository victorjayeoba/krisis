# Gate 1 result: GO

Date: 2026-12-03. All checks ran on a local anvil fork of X Layer mainnet (chain 196) against the real contracts, plus live read-only calls. Nothing was sent to mainnet and no real OKB was spent.

## Verdict

The neural-network circuit fits, runs correctly on the real TapeOut processor and costs a fraction of a cent per check. The latch works with `step`. The sell simulation works on Uniswap v3. **Go with the BNN plan. No fallback needed.**

## What was proven

| Check                                 | Result                                                                                                      | How to re-run                                                                         |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Neuron (popcount ≥ k) correct         | Exhaustive: all 1,024 inputs × 12 thresholds                                                                | `pnpm --filter bnn2tape test`                                                         |
| 32→8→2 BNN compiles                   | 1,992 to 2,015 gates (depends on weights), ~14 KB netlist                                                   | same                                                                                  |
| BNN matches on the **real processor** | 0 mismatches over 50 random inputs (OrderGuard, fork)                                                       | `anvil --fork-url https://rpc.xlayer.tech` then `pnpm exec tsx scripts/fork-check.ts` |
| Mint + tape-out flow                  | Works from a plain EOA. Mint 86k gas, tape-out 5.9M gas                                                     | same                                                                                  |
| Gas per `eval` of the BNN             | ~4.6M gas ≈ 0.00009 OKB at 0.02 gwei                                                                        | same                                                                                  |
| C3 sticky latch via `step`            | 5 NAND + 1 LATCH. Stays marked after one flag, matches local sim every beat                                 | `pnpm exec tsx scripts/latch-check.ts`                                                |
| Sell simulation                       | Buy + sell inside an always-reverting call: bought, sold, 0 bps tax both ways, 199k gas, balances unchanged | `cd contracts && forge test`                                                          |

## Facts confirmed (replace TBDs in TRD.md)

| Item                    | Value                                                                                                                          | Source                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- |
| Processor factory       | `0x1f09DAeFA827f02CBb40967cc91b259763760761`, 478 processors                                                                   | live `factory()`, `cpuCount()`        |
| OrderGuard processor    | `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355`, transistors `0x8e71FC45ff47E5a7bA1ad2960793ebAdD2739D9e`                         | live                                  |
| OrderGuard supply       | 1,806 / 10,000 transistors minted (8,194 left)                                                                                 | live                                  |
| Fee model               | mint cost = `gates × mintPrice + protocolFee` (per mint call). Tape-out = `TAPEOUT_FEE`                                        | proven on fork                        |
| OrderGuard prices       | 0.0001 OKB per gate, 0.00066 OKB per mint call, 0.0013 OKB per tape-out                                                        | live                                  |
| Processor ABI           | `tapeout(bytes,uint32,uint32) payable`, `eval(uint256,bytes)`, `step(uint256,bytes,bytes)`, `circuitInfo(uint256)`             | proven on fork                        |
| Circuit id              | Read from `TapedOut(uint256 indexed id, address indexed author, uint32, uint32)`. **`nextId()` is the last id, not the next.** | proven on fork                        |
| LATCH gates             | Need transistor id 1, NAND gates id 0                                                                                          | proven on fork                        |
| Gas                     | 0.02 gwei, block gas limit 210M                                                                                                | live                                  |
| Uniswap v3 factory      | `0x4B2ab38DBF28D31D467aA8993f6c2585981D6804` (code present)                                                                    | Uniswap docs + live                   |
| WOKB                    | `0xe538905cf8410324e03A5A23C1c177a474D59b2b`                                                                                   | Uniswap docs                          |
| USDT0                   | `0x779Ded0c9e1022225f8E0630b35a9b54bE713736`                                                                                   | live `symbol()`                       |
| WOKB/USDT0 pool (0.05%) | `0xe3BE6A0137f1b0602Fc1a4841686f43B340a5082`                                                                                   | live                                  |
| DeWEB                   | open container 0.08 OKB, SiteRegistry `0xd6EFb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6`, 24 KB chunks, max 350 chunks a file        | Fusebox research doc, not re-verified |
| TapeSend hub            | `0xe61A9C7213a6Aa616C246a2B569e555B417b25ee`. Sender must own the circuit and its container must be open                       | Fusebox research doc, not re-verified |

## Budget (OrderGuard prices)

| Item                                | OKB           |
| ----------------------------------- | ------------- |
| C2 detector, ~2,000 gates           | ~0.20         |
| C1 + C3 + C4, ~200 gates (estimate) | ~0.02         |
| 4 tape-outs + mint calls            | ~0.008        |
| DeWEB container                     | 0.08          |
| Gas for deploys, DeWEB upload, demo | ~0.01         |
| **Total**                           | **~0.32 OKB** |

Cheaper processors exist (one sells gates at 0.00001 OKB), but OrderGuard is the one Fusebox and Sotechy use and it is proven. Decision for Victor.

## Notes that change the design

- **Fee-on-transfer tokens fail the sell on Uniswap v3** (v3 does not support them), so they show as `sold = false`. That is fine: high-tax and honeypot tokens both land as risky. Document it.
- TradeSim needs a small WOKB float (0.01 WOKB is plenty). It is never spent.
- REF records in TAP-02 let one circuit call another, so the chipset can be one top circuit that REFs C1/C2/C3, if gas allows. Optional.

## Still open (not blockers)

1. Labelled scam-token dataset (Gate 2).
2. How to get a token's deployer address reliably (contract design).
3. Launching our own processor: the factory exists; the create function is not checked yet.
4. X Layer EVM version (kept `paris` for now).
5. Telegram questions for Victor: confirm the deadline, DeWEB size for a full app, any processor recommendation.
