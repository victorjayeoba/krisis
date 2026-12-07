# Krisis on X Layer: a backtest on 278 real launches

**Headline:** we checked 278 real X Layer tokens the way Krisis would have seen them 20 seconds after launch. Krisis blocked 222. **All 222 later turned out to be honeypots or rugs, and it blocked none of the 26 tokens that are still alive.**

Run Dec 7, 2026, on X Layer mainnet history (block 77,904,445 back to about 203 days before).

## Method

| Step | What | Code |
| --- | --- | --- |
| 1 | The latest 250 pairs on PotatoSwap and on UniV2. 424 of them are paired with WOKB, covering 407 unique tokens. | `census/discover.py` |
| 2 | Find each pair's creation block (binary search on the factory's `allPairsLength` at old blocks). | `census/discover.py` |
| 3 | Jump a mainnet fork to **creation + 20 blocks (~20 s)**. Run Krisis's own `FeatureExtractor` and `TradeSim` there, then again at today's block. | `contracts/test/Census.fork.t.sol` |
| 4 | Run circuits C1, C2 (the model) and C4 (the verdict) on the launch-time inputs. The offline model matches the trained one on 2,490 of 2,490 saved predictions. | `census/verdict.py` |
| 5 | Label what happened since: **honeypot** (can't be sold today, or a sell tax of 50%+), **rugged** (WOKB in the pool under 5% of what it held at launch), **alive**. | `census/verdict.py` |

129 tokens had no liquidity 20 s after their pair was created, so there was nothing to judge. That leaves **278 tokens**.

Reproduce: `python3 census/discover.py 250 census/pairs.json && python3 census/run.py && cat census/chunks/*.log | python3 census/verdict.py > census/results.json`

## What happened to them

| Fate today | Tokens | Share |
| --- | --- | --- |
| Honeypot | 216 | 78% |
| Rugged | 36 | 13% |
| Alive | 26 | 9% |

**9 out of 10 tokens launched against WOKB on these two DEXes went bad.** That's the problem Krisis exists for.

## What Krisis said at launch

| | Went bad (252) | Still alive (26) |
| --- | --- | --- |
| **Scam** (blocks the swap) | **222** (88%) | **0** |
| **Caution only** (warns, never blocks) | 11 | 11 |
| **Clear** | 19 | 15 |

- **Precision of a block: 222 of 222.** Every token Krisis would have blocked went bad.
- **Catch rate: 222 of 252** bad tokens blocked at launch, plus 11 more warned with caution.
- **Wrong blocks on live tokens: 0 of 26.**

## Where the catches come from

| Part of the chipset | Caught | Notes |
| --- | --- | --- |
| C4 trade rule: the launch-time sim bought but couldn't sell | 210 honeypots | A sell test at launch. ExitProof-style routers do this too. |
| **C2 model: "scam" from the code alone** | **12 tokens, all bad: 11 rugs + 1 honeypot** | **10 of the 11 rugs were still sellable at launch.** A sell test passes them. Krisis's model read their code and called it before the rug. |
| C2 model: "caution" | 11 more rugs warned | 20 of the 34 rugs that were sellable at launch got a block or a warning |

That second row is the case for a trained model over a single sell check: **the slow rug that looks fine at launch.**

## What it missed

- **14 rugs** got no warning at all. Their code looked ordinary, and the trade sim passed at launch.
- **5 honeypots** were sellable at launch and turned later (taxes raised after launch). A launch-time check can't see that. C3's deployer mark catches the same deployer's **next** token once one is flagged.

## Known limits

- **Caution is noisy:** it fired on 11 of the 26 live tokens (42%), in line with the test set (47 of 136 safe tokens). That's why caution never blocks.
- **The live sample is small (26).** "0 wrong blocks" is strong evidence, not proof. On the held-out test set, scam blocks 12 of 136 safe tokens (9%).
- **The honeypot label and the trade rule overlap:** both use a sell test, once at launch and once today. The blocks are still real launch-time decisions, made before anyone could have bought, but the model's 12 catches are the cleanest evidence.
- Only v2 pairs against WOKB on PotatoSwap and UniV2. No v3, no launchpads, no stablecoin pairs.
- "Rugged" means the WOKB in the pool fell below 5% of its launch level. Some of those may be slow deaths, not deliberate pulls.
- The deployer mark (C3) was off in this backtest, so it's a lower bound.
- The model was trained on BSC and Ethereum honeypots. This backtest is its first test on X Layer. Next: retrain with these 278 labelled tokens and submit the new model through ModelMarket.

## Tokens for the demo

| Case | Token | Krisis at launch | Fate |
| --- | --- | --- | --- |
| Rug the model called | `0xbc0bf6bae45c4235ebc0e5725764790a1f271111` | Scam (model) | Rugged |
| Rug the model called | `0x0000cf28fb8bb422445d440caf62206b9986c892` | Scam (model) | Rugged |
| Honeypot | `0x13e69129a41f59a17103aa29ce2fbce72ecd7999` | Scam (trapped) | Honeypot |
| Honeypot | `0x5697ca2bf5550e855e006e241223550c319169bd` | Scam (trapped) | Honeypot |
| Alive | `0x5f1f052a6c1430280e403356a1621e99fdce7777` | Clear | Alive |
| Alive, caution | `0xe7c795ba9cb3babcb5b18018eebfcca3a9c1d426` | Caution | Alive |

Full per-token results: `census/results.json`.
