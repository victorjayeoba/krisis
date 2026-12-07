# Win plan: from 28/50 to #1 by 23:59 UTC tonight

Written 19:55 UTC, Dec 7. About 4 hours left. Rival data is in [RIVALS.md](RIVALS.md).

**Verdict:** we already win on idea. The top 4 (Fusebox, Signet, Voxro, TapeBill, all 42) beat us only on being live, being provable, and being easy for a judge to try. So the plan copies their judge experience and adds the one thing none of them has: a real number from X Layer showing Krisis catches scams there.

**Blocker right now:** the deploy wallet `0xCdE2…d790` holds **0 OKB**. Nothing below works until it has about **0.1 OKB + 0.12 BEM**.

---

## 1. What the top entries do that judges reward

| Move | Who does it | Why it scores | We copy it? |
| --- | --- | --- | --- |
| "Try it in one minute" table at the very top: live app, video, DeWEB link, no wallet needed | Fusebox, Khasi, Voxro | Readiness. A judge tests the product in 60 seconds. | **Yes** |
| "Try to scam it" page with ready-made attacks, nothing moves | Fusebox | Makes the core feature obvious | **Yes**: "Try a scam token" with preset real scam and safe tokens |
| Re-run any past decision on the TapeOut processor | Fusebox explorer, Voxro prover | Proves the circuit is load-bearing, not decorative | **Yes**: Chip page replays a verdict gate by gate |
| A measured number from the real world | ExitProof (740 tokens, 12.4% fail), TapeBill (139 calls in 1 tx) | User value: proof the problem is real | **Yes, and bigger**: X Layer census |
| "What happened on mainnet" with tx links | Fusebox, TapeBill, Khasi | Readiness, trust | **Yes**: real `flag` txs + TapeSend alerts |
| DeWEB edition at `*.tapekit.org` | Fusebox, Voxro, Khasi | Integration | **Yes**, if time allows |
| One-line install for agents (MCP / npx) | Fusebox, Khasi | Reach and distribution story | Stretch |
| "Known limits, stated plainly" | Fusebox, ExitProof, TapeBill, Voxro | Judges trust honest entries more | **Yes** |
| "Who pays and how it makes money" section | Khasi, TapeBill, ExitProof | Commercial potential | **Yes** |
| "Built during the event" section | Fusebox, Khasi | A rule requirement | **Yes** |
| Chinese README | Fusebox | The OKX and TapeOut team reads Chinese | **Yes**, a short 中文 summary |
| Screenshots under the intro | Voxro | Judges skim | **Yes** |

## 2. What only we can claim (the #1 angle)

1. **The first trained ML model running as a TapeOut circuit.** TapeFly's 50-NAND fly brain is a toy. Ours is a classifier trained on 2,490 real tokens: 98% recall on risky, 96% precision on scam.
2. **An open model market.** Anyone can tape out a better detector. The contract scores it onchain against a public test set and pays its author from swap fees. That opens a new use case for TapeOut: a market for circuits that compete on accuracy. The rules ask for "mechanisms such as PoD", and this is one.
3. **It predicts the rug.** ExitProof only proves "sellable right now". Krisis reads bytecode and deployer history too, so it catches the slow rug that passes ExitProof.
4. **The first app on X Layer to use TapeSend.** Every scam flag becomes a public onchain alert.
5. **Our own processor**, "Krisis", with four circuits.

Headline for the README and video: *"Krisis read the last N tokens launched on X Layer and flagged K. Here are the ones that rugged."*

## 3. Gap: what we have vs. what #1 needs

| Piece | Today | #1 needs | Gap |
| --- | --- | --- | --- |
| Contracts and 4 circuits | Fork-tested, 24 tests | On mainnet | Fund the wallet, deploy |
| Check page | Works on the fork | Live URL on mainnet, no wallet | Sync to mainnet, host on Vercel |
| Try a scam | None | Preset tokens, one click | New, small |
| Feed / Alerts / Market | Nav links that 404 | Read-only pages with real data | Build 3 read-only pages |
| Chip replay | None | Re-run a decision on the processor | New, medium |
| Real-world number | Test set from other chains | X Layer census | Script over recent pairs on a fork |
| Mainnet activity | None | A few real `flag` txs + alerts | Flag census scams after the deploy |
| Marketing site | Buttons point to `#` | Links to the app | 2 links |
| DeWEB edition | Planned | `tapekit.org` URL | Publish the static build |
| README | Gate notes | Judge-first README + 中文 | Write |
| Video | None | 2:30, real scam caught | Script (me) + record (you) |
| Submission form | None | Processor address, circuit IDs, link, text | Fill it in |
| Name clash | Another "TripWire" exists | Distinct name | Title it "Krisis: scam-token detector" |

## 4. Execution order (UTC)

Two tracks run in parallel. **V** = Victor, **C** = Claude.

| Time | V | C |
| --- | --- | --- |
| **19:55–20:20** | Fund the deploy wallet: 0.1 OKB + 0.12 BEM (BEM from the BEM/WOKB pool in OKX Wallet swap) | Census script: list recent PotatoSwap/UniV2 pairs on X Layer, run `guard.check` on each against a mainnet fork, write `docs/CENSUS.md` |
| **20:20–20:45** | Dry run, then `--broadcast` the deploy (your keystore password) | Point the app at mainnet (`DEPLOYMENT=196 npm run sync`), check WOKB/USDT plus a known scam |
| **20:45–21:45** | Flag the top census scams on mainnet (a few txs, fills Feed + TapeSend Alerts) | Build Try a scam, Feed, Alerts, Market (read-only), then Chip replay. Fix the site links. Deploy both apps to Vercel. |
| **21:45–22:15** | Click through the live app on your phone, report what's broken | DeWEB edition: publish the static build to the C4 container. Video script ready by 22:00. |
| **22:15–23:00** | **Record the video** (2:30) and upload to YouTube | Judge-first README, 中文 summary, BUSINESS section, screenshots, form text |
| **23:00–23:30** | Fill in and submit the Google Form | Final link check, commit |
| **23:30** | **Submitted.** 29 min buffer. | |

### Go / no-go cutoffs

- **21:00** not deployed on mainnet? Drop DeWEB and Chip replay. Everything else rides on the deploy.
- **22:00** census not done? Use the test-set numbers and say plainly that the X Layer census is next.
- **22:15** the video starts no matter what. A video is worth 7 to 9 points. Every other item is worth 1 or 2.
- **23:30** submit with whatever is live.

## 5. Video (2:30)

| Time | Shows |
| --- | --- |
| 0:00–0:15 | A real rugged X Layer token chart. "1 in X new tokens on X Layer is a trap." |
| 0:15–0:45 | Paste that token into Krisis. Verdict: scam. Show the bits. |
| 0:45–1:15 | Chip page: the same verdict re-run gate by gate on the TapeOut processor. "No server. The circuit decides." |
| 1:15–1:40 | Feed + TapeSend alert of a real flag on mainnet. |
| 1:40–2:05 | Model market: anyone can submit a better detector and earn from fees. |
| 2:05–2:30 | Who it's for (wallets, DEXs, launchpads, traders), how it makes money (0.1% SafeSwap fee, API), what's next. |

## 5b. Fixing the three weak spots

### Trained on other chains: an X Layer backtest

The public RPC answers `eth_call` at old blocks (tested 5M blocks back), so we can check each token **as it was at launch** and compare with what happened later.

1. Pull `PairCreated` events from the PotatoSwap and UniV2 factories for the last ~60 days.
2. For each token, at launch block + ~20: `eth_call` FeatureExtractor + TradeSim with a code override (no deploy needed) to get its input bits.
3. Run those bits through the same netlist off-chain (`packages/bnn2tape` forward). It's the exact circuit, so the answer is the same as onchain.
4. Label the outcome today: sell fails now (honeypot), liquidity under 5% of peak (rug), or alive.
5. Publish `docs/CENSUS.md`: "Of N X Layer launches, Krisis would have flagged K at launch. R of those rugged later. It missed M rugs. It wrongly flagged F that are still alive."

That turns "trained elsewhere" into "tested here, with honest numbers". Stretch, only if the census gives 100+ labeled tokens: retrain with X Layer rows and submit the new model through ModelMarket. That shows the market working live.

### False positives: block on scam, warn on risky

- The design already blocks only on **scam**: 96% precision, blocks 12 of 136 safe test tokens (9%). **Risky** only warns.
- In the UI, rename "risky" to **"caution"**: amber, never red, never a block.
- Known limits, stated plainly: "caution fires on 47 of 136 safe test tokens; scam blocks 12 of 136", plus the X Layer census false-positive rate.
- **No owner allowlist.** It would break "nobody can change the answer". Lower the false positives by retraining through the market instead.

### Business: free to read, paid to enforce

You can't charge for a read anyone can run with `eth_call`, and you shouldn't. Free reads are the distribution. Charge where Krisis does work for someone:

| Who pays | For what | Price idea |
| --- | --- | --- |
| Traders, via wallets and aggregators | `safeSwap`: a buy that reverts if the token is a scam | 0.1% of the trade (already in code). Wallets that route users through it earn a revenue share. |
| Launchpads | Screening every launch, plus a "Krisis-checked" badge and listing in the feed | Per launch, e.g. 1 to 5 USDT |
| AI trading agents | A guarded buy inside the agent's own tx, with no API key | 0.1% per guarded trade |
| Model authors | Getting paid for a better detector | Half of all swap fees go to the champion's author (already in code) |

Pitch line: *"Free for anyone to ask. Paid when you want Krisis to stop a bad trade for you."* No new contract code tonight. This is a README and video change.

## 6. Cut tonight

npm publish of bnn2tape, the watcher bot, the retrain on X Layer data, the SafeSwap UI, MCP. None of them move the score enough to risk the deadline. Each goes in the README roadmap.

## 7. Submission checklist

- [ ] Processor address and circuit IDs C1 to C4 (from `contracts/deployments/196.json`)
- [ ] Contract addresses: guard, market, feature extractor, trade sim
- [ ] Live app URL, DeWEB URL
- [ ] YouTube video link (under 3 min)
- [ ] GitHub repo public
- [ ] Description: product, users, how we reach them, revenue, why they keep paying
- [ ] TapeOut pieces used: own processor, 4 circuits, TapeSend, DeWEB, ModelMarket
- [ ] Built during the event: everything (repo started after Oct 16)
