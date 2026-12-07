# Rival scan: X Layer TapeOut Accelerate (Dec 7, 2026)

Source: [hackathon page](https://web3.okx.com/xlayer/build-x-series). Submissions go through a private Google Form, so there is no public gallery. Rivals came from GitHub searches for repos created after Oct 1, 2026. Clones and score files: `~/dev/hack/xlayer-tapeout-rivals/` (`scores_all.tsv` has all 246 rows).

## Rules that matter

- Must use TapeOut circuits, contracts or onchain data **on X Layer**, with addresses.
- Circuit projects must submit **processor address + circuit ID**. Apps must give an access link.
- Description must cover product, target users, how to reach them, revenue model, why users keep paying.
- Prizes: 1st 20k, 5x 10k, 5x 6k USDT. That makes 11 winners.
- Judging: user value and commercial potential, innovation, ecosystem integration (DeWEB, FabX, TapeCode, TapeKit, TapeSend), product readiness and UX, demo video (3 min or less).

## The field

| Stat | Count |
| --- | --- |
| Repos cloned | 246 |
| Real entries | 204 |
| Claim mainnet | 115 |
| Score 35+ / 50 | 24 |
| Score 40+ / 50 | 7 |

Scores come from README skims, not from addresses checked onchain. Treat them as plus or minus 3.

## Top 15

| # | Entry | Value | Innov | Integ | Ready | Video | Total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Fusebox: circuit fuses for AI agent wallets | 8 | 8 | 9 | 9 | 8 | 42 |
| 2 | Signet: sealed dApp releases + browser guard | 8 | 8 | 8 | 9 | 9 | 42 |
| 3 | Voxro: paid priority inbox, TapeSend + DeWEB | 7 | 8 | 9 | 9 | 9 | 42 |
| 4 | TapeBill: API price list as a circuit, metered billing | 8 | 8 | 9 | 9 | 8 | 42 |
| 5 | Khasi: social app gated by three chips | 7 | 8 | 9 | 8 | 9 | 41 |
| 6 | CircuitWill: inheritance | 7 | 6 | 9 | 9 | 9 | 40 |
| 7 | SnipeShield: anti-sniper launch tax as a circuit | 7 | 7 | 8 | 9 | 9 | 40 |
| 8 | TapeLock | 7 | 7 | 9 | 8 | 8 | 39 |
| 9 | Forgeout | 7 | 8 | 8 | 8 | 8 | 39 |
| 10 | **ExitProof: honeypot-proof buy router** | 8 | 7 | 8 | 8 | 7 | 38 |
| 11 | Gatefold | 6 | 8 | 9 | 8 | 7 | 38 |
| 12 | FlapOut: bird brains as NAND circuits | 6 | 8 | 8 | 8 | 8 | 38 |
| 13 | NAND Arena | 6 | 8 | 9 | 8 | 7 | 38 |
| 14 | Latch: OKB DCA vaults | 7 | 6 | 8 | 9 | 8 | 38 |
| 15 | TapeFly: fruit-fly brain in 50 NAND | 5 | 9 | 8 | 8 | 7 | 37 |

The cut for a prize is about **38 to 39**.

## Direct rivals to Krisis

| Entry | Overlap | Threat |
| --- | --- | --- |
| **ExitProof** | Same problem: stop buying tokens you can't sell. Its router does a buy and sell in one tx, and the circuit gates the buy. Has a 740-token PotatoSwap census (12.4% fail). Mainnet, video. | **High.** The judges will compare you head to head. |
| SnipeShield | Anti-rug at launch time, not at buy time | Medium |
| TapeFly, Mirror Gap | Neural nets in NAND | Low. Toys, not trained classifiers. |
| XLayer Shield, STANDBY, QTrade | Risk screening | Low. Little or no circuit. |
| ayushsingh82/**TripWire** | **Same name**, agent spending guardrails | Name clash. Testnet only. |

## Where Krisis lands

| | Value | Innov | Integ | Ready | Video | Total | Rank |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Today (fork only, no app link, no video) | 7 | 9 | 9 | 3 | 0 | **28** | ~50th, no prize |
| Shipped (mainnet + live checker + video) | 8 | 9 | 9 | 8 | 8 | **42** | Top 5 contender |

**Verdict:** the idea is top tier. A trained model compiled to gates, a model market, own processor and the first TapeSend use are a stronger innovation and integration story than ExitProof's single 54-gate circuit. The gap is all readiness and video. Nothing scores without mainnet addresses, and an entry with no video loses 7 to 9 points.

## How to beat ExitProof

- Lead with what it can't do: ExitProof only tells you "sellable right now". Krisis **learns** scam patterns, flags the deployer, and catches the slow rug that ExitProof passes.
- Match its proof: put a real X Layer number in the README ("N of M recent launches flagged, X confirmed rugs").
- Rename or subtitle to avoid the TripWire clash, e.g. "Krisis: scam-token detector".
