# Krisis: an AI scam-token detector that lives on a chip

Hackathon: X Layer TapeOut Accelerate (OKX Build X series)
Deadline: **Dec 7, 2026, 23:59 UTC** (00:59 Dec 8, Lagos). The page calls it provisional.
Prize pool: 100,000 USDT. 1st 20k, five 2nd at 10k, five 3rd at 6k.
Submit: https://forms.gle/EoDNbxQ65dev1wFd9 · Support: https://t.me/+-7ouB60aYig2MmM1
Name: **Krisis** (Greek κρίσις, "judgment"). Tagline: *"A verdict on every X Layer token."*

Live docs: [WIN-PLAN.md](WIN-PLAN.md) (tonight's run), [RIVALS.md](RIVALS.md) (246 rival repos scored), [GAPS.md](GAPS.md), [BACKTEST.md](BACKTEST.md) (X Layer backtest).

---

## 0. Goal: first place, and how we get there

We are building to win 1st (20k), not to place. The field: 204 real entries, the top 4 (Fusebox, Signet, Voxro, TapeBill) score about 42/50, and the prize cut is about 38. Our closest rival is ExitProof (38): a honeypot-proof buy router.

| What wins | Why we beat the top 4 on it |
| --- | --- |
| **The idea** | The only trained ML model running as TapeOut gates, plus an open market where better models replace it and get paid. Nobody else has either. |
| **Proof on X Layer** | [Backtest](BACKTEST.md) on 278 real X Layer launches, as they were 20 s after launch: Krisis blocked 222, **all 222 went bad, 0 of 26 live tokens blocked**. The model alone called 11 rugs, 10 of them still sellable at launch, which a sell test like ExitProof's passes. |
| **Any contract can call it** | Wallets, routers, launchpads and AI agents call `check(token)` inside their own tx. Server-side scanners (GoPlus, OKX Wallet's scan) can't be enforced onchain. |
| **Integration depth** | Own processor (`KRIS`), 4 circuits using `eval` and `step`, TapeSend alerts (first app on X Layer to send one), ModelMarket. |
| **Honesty** | Known limits with numbers: caution fires on 47 of 136 safe test tokens; scam blocks 12 of 136 (9%). |

What still decides it: the mainnet deploy (readiness 3 → 8) and the video (0 → 8). Without both we land near 30/50 and win nothing.

## 1. The pitch

Scam tokens (honeypots you can buy but never sell, hidden mints, blacklists, 99% sell taxes) drain users on every EVM chain. Today's warnings come from private APIs: closed models, changeable at will, and you just trust them.

**Krisis is a small AI model compiled into NAND gates and taped out as a TapeOut circuit on X Layer.** Its inputs are read from the token itself, onchain. Any wallet, DEX, launchpad or AI agent calls it, even inside its own transaction, and gets `clear / caution / scam` back, decided by a public model nobody can quietly change. No oracle, no API, no trust.

- **Scam** blocks: SafeSwap and integrators revert.
- **Caution** warns only (amber), never blocks.
- **Clear** passes.

One line for judges: **"A scam detector that lives onchain: any contract or agent on X Layer can ask it 'is this token a trap?' before it buys, and nobody can change the answer."**

One line for the video: **"A neural network on a chip, guarding every swap."**

## 2. Why this idea (and not the others)

| Rejected idea | Why |
|---|---|
| Ajo savings circle | Nigeria only. We want global. |
| Crypto inheritance | Common hackathon idea. |
| LateGate flight-delay cover | ~6.5/10. Trusted relayer breaks the pitch, payout rule is one Solidity `if`, weak proven demand (AXA's Fizzy shut down). |

Krisis fixes all three: inputs are already onchain, the circuit **is** the product, and token-risk checks are something wallets already ship (OKX Wallet shows risk warnings today).

Taken by other entries, so we avoid: escrow (Sotechy, TapeEscrow, tapemkt), AI-agent wallets (Fusebox), compliance (certified-by-circuit, Cada Caso), games and art (CIRCUITBOSS, RuleChip, Ọnà), staking (OpenGate), circuit optimizer (Forgeout).

## 3. Target scorecard

Scored against the real field (see RIVALS.md). Today, with no mainnet deploy and no video: about **30/50**. Shipped tonight: **40 to 43**. First place needs about **45**.

| Criterion | Target | What gets us there | Proof in submission |
|---|---|---|---|
| User value and commercial potential | 8 to 9 | Global problem with real money lost. Clear buyers: wallets, DEX routers, launchpads, token listing sites. Fee per check. | `docs/BUSINESS.md`, live checker, guard contract others can call |
| Innovation | 9.5 | First verifiable AI inference as a TapeOut circuit. Oracle-free features read from the token's own code and behaviour. Rival models can compete on the same socket. | `docs/CIRCUITS.md`, gate counts, accuracy table |
| Ecosystem integration | 10 | A 4-circuit chipset using both `eval` and `step`, an open model market on TapeOut's designer economy, the full app on DeWEB, scam alerts via TapeSend, every decision replayable on the processor, and `bnn2tape`, an open-source compiler that brings verifiable AI to every TapeOut builder. See section 4. | Addresses, circuit IDs, DeWEB link, npm package |
| Product readiness and UX | 8 | Paste address, get verdict with plain reasons. SafeSwap guard that refuses flagged tokens. Works on phone. Live on mainnet. | Live link, 3-click flow |
| Demo video | 9 | A real scam token blocked live, a real token passes, then show the chip's gates deciding. | 2:30 video |

## 4. TapeOut use: the 10/10 version

Rule: use every major TapeOut piece for a real reason, and give something back that grows the ecosystem. The judges score "potential to expand TapeOut into new use cases" directly.

| # | TapeOut piece | How Krisis uses it | Why it counts |
|---|---|---|---|
| 1 | **Circuits** | A 4-circuit chipset (below), not one circuit. | More of the logic lives on TapeOut, less in Solidity. |
| 2 | **`eval` + `step`** | `eval` for encoder, detector and verdict. `step` with a LATCH for the deployer mark. | Uses both modes. The memory does real work: scammers redeploy. |
| 3 | **Designer economy** | Open model market. Anyone submits a detector circuit; the best score on the public test set takes the socket and earns per check. | TapeOut's core economics become the product's improvement engine. |
| 4 | **DeWEB + TapeKit** | The whole checker app is served from DeWEB, not just one page. | The full product runs on TapeOut's web layer. |
| 5 | **TapeSend** | Every scam flag is posted to an onchain alert inbox that wallets and bots subscribe to. | A live scam feed, a real use. |
| 6 | **Verifiability** | Every decision re-runs in the browser through the processor's own `eval` / `step`. | Proves the chip decided, not us. |
| 7 | **Give-back: `bnn2tape`** | Open-source npm CLI: turn any small binary neural network into a TAP-02 netlist, verify it against the processor, ready to tape out. | **The 10/10 move.** Opens verifiable onchain AI to every TapeOut builder. |
| 8 | **Own processor** (only if simple) | A "Krisis security processor" other security circuits mint on, earning mint revenue. | Uses TapeOut's top layer. Drop if the docs make it hard. |

Build 1 to 7. Number 7 matters most. Number 8 only if Gate 1 says it is simple. If any piece turns out impossible, drop it and say so in the README; the score lands around 9.

### The chipset

| Circuit | Mode | Input → output |
|---|---|---|
| **C1 Feature Encoder** | `eval` | Raw numbers (buy tax, sell tax, code size, holder share) → bucket bits via comparators |
| **C2 Detector** | `eval` | C1 bits + static code bits → `risky`, `scam` + top reason bits (the BNN) |
| **C3 Deployer Mark** | `step` (LATCH) | "This deployer shipped a flagged token" → set forever. Output feeds C4. |
| **C4 Verdict** | `eval` | C2 outputs + C3 mark + "sell simulation failed" → final `safe / risky / scam` |

## 5. How it works

```mermaid
flowchart LR
    U[Wallet / DEX / user] -->|check token| G[KrisisGuard.sol]
    G -->|read code + simulate trade| F[FeatureExtractor.sol]
    F -->|raw values| G
    G -->|eval| C1[C1 Encoder]
    C1 --> C2[C2 Detector]
    G -->|step| C3[C3 Deployer Mark]
    C2 --> C4[C4 Verdict]
    C3 --> C4
    C4 -->|verdict + reasons| G
    G -->|safe: swap / scam: revert| U
    G -->|scam flag| T[TapeSend alert inbox]
    G -->|Decision event| E[Explorer + DeWEB app]
```

All circuits run on a TapeOut processor. Solidity only reads the token, calls the circuits, and acts on the answer.

### 5.1 Features (all onchain, no oracle)

Two kinds. Raw numbers go through C1; yes/no facts go straight to C2. About 32 bits in total:

**Static, from the token's bytecode** (`extcodecopy`):
- Has selectors for owner mint, blacklist, set fee, pause trading, set max tx, exclude from fee
- Uses `DELEGATECALL` / `SELFDESTRUCT` / is a proxy pattern
- Code size bucket
- Owner still set (`owner()` returns non-zero)

**Dynamic, from simulating a trade** (buy then sell inside a call that always reverts, so nothing really moves):
- Sell succeeded at all (the honeypot test)
- Buy tax bucket, sell tax bucket
- Transfer to a fresh address succeeded

Shortcut: dynamic features need the token to have a pool on an X Layer DEX. Tokens with no pool get static features only and a lower-confidence flag.

### 5.2 The model (C2)

- **Binarized neural network**: weights are +1/-1, so `XNOR` with a fixed weight is just a wire or a NOT gate. Each neuron becomes "count the 1s, compare to a threshold", which is pure NAND logic.
- Start size: 32 inputs → 8 hidden → 2 outputs (`risky`, `scam`). Grow only if accuracy needs it and gates allow.
- Train in Python (PyTorch with straight-through estimator), export weights, compile to a TAP-02 netlist with `bnn2tape`.
- Reason bits: the guard also returns which top features fired, so the UI can say *why* ("can't be sold", "owner can mint").

**Fallback if the network is too big to mint or eval:** a hand-built rule circuit over the same features. Innovation drops to ~7.5, everything else stays.

### 5.3 `bnn2tape` (the give-back)

- Input: exported BNN weights + thresholds (JSON).
- Output: TAP-02 netlist, gate count, depth, and a test-vector file.
- `bnn2tape verify`: runs the vectors through a local evaluator and, with an RPC, through the real processor on a fork. Fails on any mismatch.
- Published on npm with a README example: "train a tiny model, get a circuit".
- We build it anyway for C2, so it costs packaging time, not new work.

### 5.4 Data

- Label scam vs safe tokens from public EVM chains (bytecode is the same on every EVM chain, so Ethereum/BSC data trains a model that runs on X Layer).
- Sources to check: public honeypot/rug datasets from research papers, token-security APIs for labels only (training time, never at runtime), plus a hand-checked X Layer set for the test table.
- Hold out a test set. Report precision and recall honestly, including misses.

### 5.4b X Layer backtest

The model was trained on BSC and Ethereum honeypots, so we prove it on X Layer before a judge asks:

1. `census/discover.py`: the latest 250 pairs on PotatoSwap and UniV2 → 424 tokens paired with WOKB, launched 0 to 203 days ago, with each pair's creation block (binary search on `allPairsLength` at old blocks).
2. `contracts/test/Census.fork.t.sol`: `vm.rollFork` to launch block + 20, run the real `FeatureExtractor` and `TradeSim`, then the same at today's block.
3. `census/verdict.py`: runs C1, C2 and C4 offline (matches the trained model on 2,490 of 2,490 saved predictions) and labels each token's fate today: honeypot, rugged (WOKB in pool under 5% of launch), alive, or never had liquidity.
4. Result in [BACKTEST.md](BACKTEST.md): rugs caught before they happened, rugs missed, alive tokens wrongly flagged.

If enough labelled X Layer tokens come out of it (100+), retrain with them and submit the new model through ModelMarket. That shows the market working live.

### 5.5 Contracts (Foundry)

- `FeatureExtractor.sol`: bytecode scan + trade simulation → raw values and bits.
- `KrisisGuard.sol`:
  - `check(token) → (verdict, reasons)`: anyone, view-style.
  - `safeSwap(...)`: wraps an X Layer DEX router, reverts if the circuit says scam.
  - Calls C1, C2, C4 with `eval` and C3 with `step` (only when a token is flagged, to set the deployer mark).
  - Posts each new scam flag to the TapeSend alert inbox.
  - `Decision(token, features, verdict)` event so every decision can be re-run.
  - Fee per check, split between circuit designer and protocol (only on `safeSwap` and paid integrations, free `check` for users).
- **Model socket**: the guard points to a circuit ID. A better model can be proposed; if it beats the current one on the public test set, it takes the socket and its designer earns the fees. This is the TapeOut-native part judges will like.

### 5.6 App

- Next.js on Vercel, wagmi + viem. Static export of the same app goes to DeWEB.
- **Checker**: paste address → verdict, reasons, the exact feature bits, and a "re-run on the processor" button.
- **SafeSwap**: small swap UI through the guard.
- **Explorer**: every recorded decision, replayable.
- **Model page**: the chipset drawn as gates, accuracy table, gate counts, circuit IDs.
- **Model market page**: current champion, submitted rivals, their test-set scores, fees earned.
- **Alerts page**: the TapeSend scam feed.
- **DeWEB edition**: the whole app, stored in the circuit's container, served via TapeKit.

## 6. Verification (non-negotiable)

- Model in Python, compiled netlist in a local evaluator, and the real processor on a mainnet fork must give the **same output on every test vector**. Any mismatch blocks minting.
- Exhaustive check on the neuron building block (popcount ≥ threshold), C1's comparators, C3's latch over several ticks, and C4 for all inputs.
- Feature extractor tested on known scam and known safe tokens on a fork.
- Foundry tests: guard blocks scam, passes safe, simulation never moves real funds, fees split right.

## 7. Business (for BUSINESS.md)

**Free to read, paid to enforce.** Anyone can read `check()` with `eth_call`, so a per-check fee can't be enforced, and it shouldn't be: free reads are the distribution. We charge when Krisis does work for someone.

| Who pays | For what | Price |
| --- | --- | --- |
| Traders, via wallets and aggregators | `safeSwap`: a buy that reverts if the token is a scam | 0.1% of the trade (in code). Wallets that route through it get a revenue share. |
| AI trading agents | A guarded buy inside the agent's own tx, no API key | 0.1% per guarded trade |
| Launchpads | Screening every launch, a "Krisis-checked" badge, a place in the feed | 1 to 5 USDT per launch |
| Model authors (they earn) | Building a better detector | Half of all swap fees go to the champion's author (in code) |
| Our processor (`KRIS`) | Other security circuits minted on it | Mint revenue |

- **Users**: anyone buying new tokens. **Buyers**: wallets, DEX routers, launchpads, listing sites, trading bots and AI trading agents.
- **Why they pay**: a public, tamper-proof check they can enforce onchain and show their users, with no API key, rate limit or vendor that can change answers.
- **Why not GoPlus or OKX Wallet's scan**: those are servers. A contract can't call them inside a transaction, and their answers can change without notice.
- **Moat**: the model market. Designers compete to beat the current model on a public test set, so the detector keeps improving without us.
- **Go to market**: X Layer DEXs and launchpads first, then OKX Wallet as the obvious partner, then other EVM chains (same circuit logic).
- **Next**: more features (liquidity lock, holder concentration), bigger models as gate budgets allow, risk scores for AI trading agents.

## 8. Build order (with go / no-go gates)

The deadline is fixed, so this is ordered by risk: kill the unknowns first.

Status at 21:00 UTC Dec 7: Gates 1 to 3 done on a fork (commits `5b3585b`, `a6712f8`, `efdf28e`, `9b8b4df`). Gate 4 app pages built on fork data. **Mainnet deploy blocked on funding the deploy wallet.**

### Gate 1: is it possible? (do first)
- [ ] Join Telegram. Ask for: docs, TAP-02 spec, processor list, **max gates per circuit**, mint fee, how a contract sends via **TapeSend**, what **TapeCode** and **FabX** expose to apps, how to **launch a processor**, **DeWEB storage size limit**.
- [ ] Read Fusebox, Sotechy, Forgeout source for mint flow, processor ABI, TapeSend and DeWEB usage.
- [ ] Compile one neuron (32-bit popcount ≥ threshold) to NAND. Count gates. Eval it on the real processor on a fork. Measure gas.
- [ ] Prototype the sell-simulation on a fork against one real X Layer token.
- [ ] Prototype C3's latch with `step` on a fork.
- **Go if**: a 32→8→2 network fits the gate limit and evals for a sane gas cost. **Else**: switch to the rule-circuit fallback now, not later.
- Mark each of pieces 4, 5, 8 in section 4 as in or out based on the answers.

### Gate 2: does the model work?
- [ ] Build the dataset, extract features, train, measure accuracy.
- [ ] Compile to netlist with `bnn2tape`, match Python output on every test vector.
- [ ] Build C1, C3, C4 and test them exhaustively.
- **Go if**: useful precision on the held-out set. Publish the numbers either way.

### Gate 3: onchain
- [ ] Mint the 4 circuits. Deploy extractor + guard + model market. Fork tests pass, then mainnet.
- [ ] Wire TapeSend alerts.
- [ ] Own processor, only if Gate 1 said it is simple.

### Gate 4: product
- [ ] Checker, SafeSwap, explorer, model page, market page, alerts page.
- [ ] Full app on DeWEB.
- [ ] Publish `bnn2tape` to npm with a README example.
- [ ] Find 2 real scam tokens and 2 real safe tokens on X Layer for the demo.

### Gate 5: ship
- [ ] X Layer backtest → BACKTEST.md, real scam tokens as Try-a-scam presets.
- [x] "Risky" shown as **Caution** (amber, warns, never blocks).
- [ ] README: "Try it in one minute" table first (live app, video, DeWEB, no wallet), then "For judges" table (criterion → what we built → link), mainnet tx links, known limits with numbers, business, built during the event, 中文 summary.
- [ ] BUSINESS.md, CIRCUITS.md, architecture diagram.
- [ ] Video.
- [ ] Submit **by 23:30 UTC Dec 7** (the 18:00 target slipped).

Cut order if late: own processor → model market → TapeSend alerts → full DeWEB app (keep a DeWEB checker page) → explorer polish → SafeSwap (keep `check`). Never cut: working chipset on mainnet, checker UI, `bnn2tape` on npm, video.

## 9. Video script (2:30)

| Time | Scene |
|---|---|
| 0:00 to 0:15 | Hook: someone buys a token, tries to sell, "transaction failed". "You just got honeypotted." |
| 0:15 to 0:35 | Problem: scam tokens everywhere, and today's warnings come from closed APIs you have to trust. |
| 0:35 to 1:25 | Demo: paste a real X Layer scam token from the backtest → blocked with reasons. A real safe token → clear. A caution token → amber warning, not a block. Re-run the decision on the processor. |
| (inside 0:35 to 1:25) | The backtest number: "Run on N real X Layer launches as they were at launch, Krisis flagged K, and R of them rugged later." |
| 1:25 to 1:55 | The chipset: the neural network drawn as gates, the deployer latch catching a scammer's second token, the TapeSend alert. "Same answer for everyone, unless a better model beats it in public." |
| 1:55 to 2:15 | Users and money: free to read, paid to enforce. 0.1% on guarded trades, launchpad screening, half the fees to the best model's author. |
| 2:15 to 2:25 | Give-back: `npx bnn2tape`: "any TapeOut builder can now put AI on a chip." |
| 2:25 to 2:30 | Close: "A neural network on a chip, guarding every swap." Links. |

## 10. Risks

| Risk | Fallback |
|---|---|
| Network too big for the gate limit or too costly to eval | Smaller net, fewer features, or rule circuit (decided at Gate 1) |
| No good labelled dataset | Hand-label a smaller set from known scam lists, lean on rule features |
| Trade simulation blocked by some tokens | Treat "simulation failed" as its own feature (it is itself suspicious) |
| Few scam tokens on X Layer for the demo | Deploy our own labelled honeypot test token on X Layer, clearly marked as a test |
| Model gets a famous token wrong | Show the accuracy table honestly, and explain the model market as how it improves |
| Model trained on BSC and Ethereum, not X Layer | X Layer backtest (5.4b) with numbers either way, then retrain through ModelMarket |
| Caution fires on many safe tokens (47 of 136 on test) | Caution only warns. Only scam blocks (12 of 136). Both stated in known limits. |
| Judges ask "why not GoPlus / OKX Wallet's scan" | Those are servers. Krisis is callable inside any contract's tx and can't be changed quietly. |
| Mint or deploy costs (4 circuits now) | Set an OKB budget before Gate 3 |
| TapeSend / DeWEB / processor launch not usable from our side | Drop that piece, say so in the README, score lands ~9 |
| Chaining 4 circuits costs too much gas per check | Merge C1 + C4 into C2, keep C3 separate for `step` |

## 11. Open questions (answers, not guesses)

- Max gates per circuit and eval gas on the processor. Which processor to use (OrderGuard `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355` per other teams, unverified).
- Mint fee per circuit.
- How a contract sends a TapeSend message.
- What TapeCode and FabX expose to outside apps.
- What launching our own processor takes.
- DeWEB storage limit for a full static app.
- Main DEX router on X Layer for the trade simulation and SafeSwap.
- Best public labelled scam-token dataset.
- Whether the deadline moves.
