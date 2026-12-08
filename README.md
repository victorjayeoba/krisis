<p align="center">
  <img src="docs/brand/krisis-logo-256.png" width="96" alt="Krisis logo" />
</p>

<h1 align="center">Krisis</h1>

<p align="center"><b>A verdict on every X Layer token.</b><br/>A trained neural network, taped out as logic gates, judging scam tokens onchain.</p>

<p align="center">
  <img alt="X Layer" src="https://img.shields.io/badge/X%20Layer-chain%20196-99ff4b?labelColor=141615" />
  <img alt="TapeOut" src="https://img.shields.io/badge/TapeOut-4%20circuits%20%C2%B7%201%2C609%20NAND%20%2B%201%20LATCH-99ff4b?labelColor=141615" />
  <img alt="Own processor" src="https://img.shields.io/badge/processor-KRIS-99ff4b?labelColor=141615" />
  <img alt="TapeSend" src="https://img.shields.io/badge/TapeSend-live%20scam%20alerts-99ff4b?labelColor=141615" />
  <img alt="DeWEB" src="https://img.shields.io/badge/DeWEB-tape%3A%2F%2F1.2.501.tape-99ff4b?labelColor=141615" />
  <br/>
  <img alt="Model" src="https://img.shields.io/badge/model-ternary%20net%2C%201%2C389%20gates-f2b84b?labelColor=141615" />
  <img alt="Backtest" src="https://img.shields.io/badge/X%20Layer%20backtest-222%2F222%20blocks%20went%20bad-ff6b5e?labelColor=141615" />
  <img alt="Tests" src="https://img.shields.io/badge/Foundry-25%20tests-f2b84b?labelColor=141615" />
  <img alt="Hackathon" src="https://img.shields.io/badge/built%20for-X%20Layer%20TapeOut%20Accelerate-f2f2f2?labelColor=141615" />
</p>

<p align="center">
  <a href="docs/JUDGES.md"><b>Judge it in 5 minutes</b></a> ·
  <a href="#try-it-in-one-minute">Try it</a> ·
  <a href="#for-judges">For judges</a> ·
  <a href="docs/BACKTEST.md">Backtest</a> ·
  <a href="#case-file-one-rug-to-the-wei">Case file</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#business">Business</a> ·
  <a href="#中文简介">中文</a>
</p>

| 278 | 222 of 222 | 0 of 26 | 10 | 1,389 |
| :---: | :---: | :---: | :---: | :---: |
| real X Layer launches backtested | blocks that later rugged or became honeypots | live tokens wrongly blocked | rugs the model called while a sell test still passed them | NAND gates in the trained detector |

Krisis is a scam-token detector that lives onchain. A neural network, trained on 2,490 real tokens, is compiled into NAND gates and taped out as TapeOut circuits on X Layer. Any wallet, DEX, launchpad or AI agent can ask it "is this token a trap?" inside its own transaction, and nobody can quietly change the answer.


> **Backtested on X Layer:** we checked 278 real tokens the way Krisis would have seen them 20 seconds after launch. Krisis blocked 222. **All 222 later became honeypots or rugs. It blocked none of the 26 that are still alive.** [Full backtest](docs/BACKTEST.md)

<p align="center">
<img src="docs/readme/hero.png" width="880" alt="Krisis landing page: the headline Scam detection for honeypots over a dome of green pins, with verdict cards for WOKB (Clear) and a flagged token (Scam) moving across it" />
<br/>
<sub>The landing page. Each card on the globe is a live verdict read from the guard contract.</sub>
</p>

## Case file: one rug, to the wei

A sell test passed this token. Krisis didn't. Every row below is onchain.

| When (UTC, 20 Jun 2026) | What happened | Proof |
| --- | --- | --- |
| 11:28:02 | `0xbc0b…1111` gets a PotatoSwap pool. The deployer seeds it with 20.6 WOKB. | [pair `0xc583…f3d8`](https://web3.okx.com/explorer/x-layer/evm/address/0xc583cb949e2d51dc47162c2d31dc8ef663edf3d8), block 63185846 |
| +20 s | Buy and sell both work, 0% tax. A sell test calls it safe. The Krisis model, given the same launch-time state, calls it **Scam** from the code alone. | [Backtest](docs/BACKTEST.md), and flagged on mainnet today in [`0x8113…82f1`](https://web3.okx.com/explorer/x-layer/evm/tx/0x8113356a44f6c6be5feec12807892ac39d68f3adf0afdf7580c6f922034982f1) |
| next 20 min | 40 buys. The pool grows to 64.06 WOKB. | 54 `Swap` events on the pair |
| 11:48:35 | The deployer `0x3E6a…AC1D`, the token's `owner()`, removes the liquidity and takes **64.018806878683641880 WOKB**. | [`0x02ff5d…f94a`](https://web3.okx.com/explorer/x-layer/evm/tx/0x02ff5dd58f25351e243aa8a93b1135c7f5ba77a07024c3fdbe030365836df94a), `Burn` event |
| next block | The deployer dumps the leftover tokens. The pool is left with 0.0000633 WOKB. | [`0x9eafaf…b61d`](https://web3.okx.com/explorer/x-layer/evm/tx/0x9eafaff9bfb31eb0c14072bcb5ec33522f414e566dab5a6ae834b6324cc0b61d) |

**43.42 WOKB taken from buyers in 20 minutes 33 seconds.** Krisis was not live on mainnet in June: the call comes from replaying the token as it looked 20 seconds after launch, the same way as the whole [backtest](docs/BACKTEST.md).

## Try it in one minute

| | |
| --- | --- |
| **Check any token** (no wallet needed) | [usekrisis.vercel.app/check](https://usekrisis.vercel.app/check) |
| **Watch the demo** (2:16) | [youtube.com/watch?v=mzTUu1iPx_0](https://www.youtube.com/watch?v=mzTUu1iPx_0) |
| **See every verdict** (Feed) and **scam alerts** (TapeSend inbox) | [Feed](https://usekrisis.vercel.app/feed) · [Alerts](https://usekrisis.vercel.app/alerts) |
| **The model market** | [Market](https://usekrisis.vercel.app/market) |
| **Onchain edition** (DeWEB, the whole app served from X Layer) | [1-2-501.tapekit.org](https://1-2-501.tapekit.org/) · `tape://1.2.501.tape` |

Try these real X Layer tokens from the backtest:

| Token | Krisis said at launch | What happened |
| --- | --- | --- |
| `0xbc0bf6bae45c4235ebc0e5725764790a1f271111` | **Scam** (the model, from code alone) | Rugged. It was still sellable at launch. |
| `0x13e69129a41f59a17103aa29ce2fbce72ecd7999` | **Scam** (bought but couldn't sell) | Honeypot |
| `0x5f1f052a6c1430280e403356a1621e99fdce7777` | **Clear** | Alive |
| `0xe7c795ba9cb3babcb5b18018eebfcca3a9c1d426` | **Caution** (warns, doesn't block) | Alive |

## What it looks like

Feed and Alerts are from X Layer mainnet: three real scam tokens flagged by the deployed guard. The check and chip screenshots are from a mainnet fork seeded by `scripts/fork-setup.sh`.

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/readme/check-scam.png" alt="Check page showing a Scam verdict for token 0x3674...c471" /><br/>
<sub><b>Scam.</b> The test trade bought the token but couldn't sell it, and its deployer had already launched a flagged token.</sub>
</td>
<td width="50%" valign="top">
<img src="docs/readme/check-clear.png" alt="Check page showing a Clear verdict for USD₮0" /><br/>
<sub><b>Clear.</b> USD₮0: a test buy and sell both went through with normal tax.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/readme/feed.png" alt="Feed page on mainnet listing three tokens judged Scam by model 2, deployers flagged" /><br/>
<sub><b>Feed.</b> Every <code>Decision</code> event the guard wrote, newest first, with the model that judged it.</sub>
</td>
<td width="50%" valign="top">
<img src="docs/readme/alerts.png" alt="Alerts page showing TapeSend messages titled Krisis: scam token" /><br/>
<sub><b>Alerts.</b> Live on mainnet. Each flagged scam posts a public TapeSend message any wallet or bot can read.</sub>
</td>
</tr>
</table>

<p align="center">
<img src="docs/readme/market.png" width="880" alt="Model market page: champion circuit #2 scoring 815 of 914 on 457 test samples" />
<br/>
<sub><b>Model market.</b> The champion detector scores 815 of 914 on 457 public test samples. Beat it onchain and you replace it.</sub>
</p>

## For judges

Short on time? The [5-minute judging guide](docs/JUDGES.md) has a click path, every mainnet transaction and copy-paste checks.

| Criterion | What we built | Proof |
| --- | --- | --- |
| **User value and commercial potential** | 9 in 10 tokens launched against WOKB on PotatoSwap and UniV2 went bad. Krisis blocks them before the buy, free to read and paid to enforce. | [Backtest](docs/BACKTEST.md), [Business](#business) |
| **Innovation** | A trained ML classifier running as TapeOut gates, plus an open market where a better model replaces it and its author gets paid. `bnn2tape` compiles any small ternary net to a TapeOut netlist. | [How it works](#how-it-works), `packages/bnn2tape` |
| **Ecosystem integration** | Our own processor (`KRIS`), 4 circuits using both `eval` and `step`, live TapeSend alerts for every flagged scam, the full app hosted on DeWEB, ModelMarket scoring models onchain with `eval`. An MCP server and SDK so any AI agent can check a token before it buys. | [Built on TapeOut](#built-on-tapeout), [DeWEB edition](https://1-2-501.tapekit.org/), [For AI agents](#for-ai-agents) |
| **Product readiness and UX** | Paste a token, get Clear / Caution / Scam with plain reasons and every circuit's bits. Replay any verdict on the processor. 25 Foundry tests, including end-to-end runs and the backtest on an X Layer fork. | [Run it](#run-it) |
| **Demo video** | A real X Layer rug Krisis called at launch, the circuit deciding live, the model market. | [Watch (2:16)](https://www.youtube.com/watch?v=mzTUu1iPx_0) |

### Submission facts

| | |
| --- | --- |
| Chain | X Layer mainnet (196) |
| Processor (`KRIS`) | [`0xa0DFB9fCC31637CC4e6867D549b59B9236eB36Fc`](https://web3.okx.com/explorer/x-layer/evm/address/0xa0DFB9fCC31637CC4e6867D549b59B9236eB36Fc) |
| Circuit IDs | C1 encoder `1`, C2 detector `2`, C3 deployer mark `3`, C4 verdict `4` |
| KrisisGuard | [`0xa66f9DbCb28695Dd786c384a16C39544311a4210`](https://web3.okx.com/explorer/x-layer/evm/address/0xa66f9DbCb28695Dd786c384a16C39544311a4210) |
| ModelMarket | [`0x460A549767444b0A43093AA9ac064fCB88d64a24`](https://web3.okx.com/explorer/x-layer/evm/address/0x460A549767444b0A43093AA9ac064fCB88d64a24) |
| FeatureExtractor | [`0xd9AA718ca7C11B7Ad004d0e66F73558DD469F70A`](https://web3.okx.com/explorer/x-layer/evm/address/0xd9AA718ca7C11B7Ad004d0e66F73558DD469F70A) |
| TradeSim | [`0x6D73FD3275c03Fc0E1d4b771e724DA016B0109cB`](https://web3.okx.com/explorer/x-layer/evm/address/0x6D73FD3275c03Fc0E1d4b771e724DA016B0109cB) |
| Seed detector | Circuit `2`, scored onchain by ModelMarket: 815 of 914 over 457 test samples, crowned champion |
| All addresses | [`contracts/deployments/196.json`](contracts/deployments/196.json) |
| Built | Everything in this repo was built during the event (first commit Dec 3, 2026) |

### Proof on X Layer mainnet

| Step | Transaction |
| --- | --- |
| Processor `KRIS` created from the official factory | [`0xe2891e…8d0e`](https://web3.okx.com/explorer/x-layer/evm/tx/0xe2891e388c30d5e15eb239e044dca07162ed0977093839a2a964673143598d0e) |
| C1 to C4 taped out | [C1](https://web3.okx.com/explorer/x-layer/evm/tx/0x92893d49ce8ae6c29b2165a9ea9d781f3b2d33bcee894b245fd3df92875c3975) · [C2](https://web3.okx.com/explorer/x-layer/evm/tx/0x3bff8c5e5f268f6eff739d6cc326a4c3d053c225689262b4ecf800b4cbcbff0c) · [C3](https://web3.okx.com/explorer/x-layer/evm/tx/0xd52b8f9660b0b88743ed03c99d9e1d80030b02fd94db17dcae02213489b11913) · [C4](https://web3.okx.com/explorer/x-layer/evm/tx/0x5d0a418a75a0b732005efa34be2abcfe81957886079c5b160fcec6c56477f161) |
| TapeSend alert container opened | [`0x2e3be7…ed92`](https://web3.okx.com/explorer/x-layer/evm/tx/0x2e3be78798b31c3ec48abb7e54d736926edcee17f9319d35099d08a1b689ed92) |
| Seed model scored 815 / 914 onchain and crowned detector | [`0x0186f0…9fee`](https://web3.okx.com/explorer/x-layer/evm/tx/0x0186f065d69062dba9088f7cdd0c979ffcc426f457a5247a07ca1279115f9fee) |
| Scam flags, each posting a TapeSend alert | [1](https://web3.okx.com/explorer/x-layer/evm/tx/0xd026c406aabdcda2b9ad7ebfcf8c145064d8cb51e3a0cfe7eed3e345c6d1208c) · [2](https://web3.okx.com/explorer/x-layer/evm/tx/0x9e2b533a7e829867fb53f9313aa592a6a090e49aa03ec9a1a36366303df6b357) · [3](https://web3.okx.com/explorer/x-layer/evm/tx/0x8113356a44f6c6be5feec12807892ac39d68f3adf0afdf7580c6f922034982f1) · [4](https://web3.okx.com/explorer/x-layer/evm/tx/0xb5ae377ed906bfe478bcc803da6a91d296f544eae941aad94e59a468283c336e) |

Run the trained model on the processor yourself. Test sample 50 is a scam, and the chip agrees:

```bash
cast call 0xa0DFB9fCC31637CC4e6867D549b59B9236eB36Fc 'eval(uint256,bytes)(bytes)' 2 0x80c31e --rpc-url https://rpc.xlayer.tech
# 0x03: caution and scam
```

## The problem

Scam tokens drain buyers on every EVM chain: honeypots you can buy but never sell, hidden mints, blacklists, 99% sell taxes, and the slow rug that looks fine on day one.

The warnings people rely on today come from servers: closed models whose answers can change without notice. A smart contract can't call them inside a transaction, so a router, launchpad or trading agent can't enforce them.

## Our firsts

- **The first trained ML model running as a TapeOut circuit**, as far as we know: a 21-input ternary neural network, 1,389 NAND gates, with 0 mismatches against the real TapeOut processor on 60 real token vectors.
- **The first open market for detector circuits.** Anyone tapes out a better model. ModelMarket scores it onchain against a public labelled test set. If it wins, it becomes the guard's detector and its author earns half of all swap fees.
- **Among the first apps on X Layer to use TapeSend.** When we started building, the TapeSend hub on X Layer had never carried a message. Every Krisis scam flag posts a public alert to it: the [first](https://web3.okx.com/explorer/x-layer/evm/tx/0xd026c406aabdcda2b9ad7ebfcf8c145064d8cb51e3a0cfe7eed3e345c6d1208c) flagged a honeypot, the [third](https://web3.okx.com/explorer/x-layer/evm/tx/0x8113356a44f6c6be5feec12807892ac39d68f3adf0afdf7580c6f922034982f1) a rug the model called from code alone.
- **A model that sees the slow rug.** In the backtest, the model alone called 11 rugs before they happened, and 10 of them were still sellable at launch. A sell test passes those tokens. Krisis read their code.

## How it works

```mermaid
flowchart LR
  T[Token address] --> FX[FeatureExtractor<br/>reads the token's bytecode]
  T --> SIM[TradeSim<br/>buys and sells inside a reverting call]
  FX --> C1[C1 encoder<br/>175 NAND]
  SIM --> C1
  C1 --> C2[C2 detector<br/>trained net, 1,389 NAND]
  C2 --> C4[C4 verdict<br/>40 NAND]
  C3[C3 deployer mark<br/>LATCH, step] --> C4
  SIM --> C4
  C4 --> V{Clear / Caution / Scam}
  V -->|scam| A[TapeSend alert + deployer marked]
```

1. **Features, all onchain, no oracle.** `FeatureExtractor` scans the token's bytecode for 18 capabilities: owner mint, blacklist, adjustable fee, pause trading, max-tx limits, fee exclusions, delegatecall, selfdestruct, `tx.origin` checks and more. `TradeSim` buys and sells a tiny amount inside a call that always reverts, so it measures taxes and sellability without moving funds.
2. **C1** turns raw numbers (code size, buy tax, sell tax) into bucket bits.
3. **C2**, the detector, is a ternary neural network (weights +1, 0, −1) compiled to NAND gates by `bnn2tape`. It answers "caution" and "scam" from the code alone.
4. **C3** is a one-bit latch per deployer, run with `step`. Once a deployer ships a flagged token, their next token starts as a scam, even if they renounce ownership.
5. **C4** combines the model with hard trade rules: a token you can buy but not sell, or a tax of 50% or more, is a scam whatever the model says.

**Scam blocks. Caution only warns. Clear passes.** `safeSwap` reverts on scam, and any contract can do the same with one call.

<p align="center">
<img src="docs/readme/chip-replay.png" width="880" alt="The four circuits C1 to C4 drawn as chips with their input and output pins for one scam token" />
<br/>
<sub>Every check shows the bits each circuit read and wrote. Here C3's latch says the deployer is marked, and C4 outputs scam. One click replays the same bits on the processor.</sub>
</p>

### Call it from your contract

```solidity
KrisisGuard.Report memory r = krisis.check(token);
if (r.scam) revert("Krisis: scam token");
```

`check` is free to read with `eth_call`. Calling it inside a transaction costs only gas.

## For AI agents

Any agent can ask Krisis before it buys. Three read-only tools: no key, nothing is signed or sent.

| Tool | Returns |
| --- | --- |
| `krisis_check_token(token)` | `clear`, `risky` or `scam`, the reasons in plain words and what the token's code can do |
| `krisis_recent_alerts(limit)` | The latest scam alerts posted through TapeSend |
| `krisis_is_deployer_marked(address)` | Whether this wallet already launched a token Krisis flagged |

Add it to Claude Code (or any MCP client) from a clone of this repo:

```bash
pnpm install
claude mcp add krisis -- node packages/mcp/src/index.ts
```

Then ask: *"Should I buy 0xbc0bf6bae45c4235ebc0e5725764790a1f271111 on X Layer?"* The agent calls `krisis_check_token` and gets back:

```json
{
  "verdict": "scam",
  "reasons": [
    "Its deployer already launched a token Krisis flagged as a scam.",
    "The detector model matched its code to known scam tokens."
  ],
  "codeCanDo": ["It can block wallets from moving tokens", "The owner can switch trading on or off", "..."]
}
```

The [`krisis-guard` skill](skills/krisis-guard/SKILL.md) tells the agent what to do with it: never buy a scam, ask on risky. For code, the same calls are in the SDK:

```ts
import { krisis } from "@krisis/sdk";

const { verdict, reasons } = await krisis().check("0x...");
```

Both are tested against mainnet: `pnpm --dir packages/sdk test:live` and `pnpm --dir packages/mcp test:live`.

## The model

| Output | Precision | Recall | Meaning |
| --- | --- | --- | --- |
| Caution | 87% | **98%** | Catches 315 of 321 scams in the test set. Some safe tokens get a warning. |
| Scam | **96%** | 89% | When it says scam, it's right 96% of the time. |

Trained on 2,033 tokens and tested on 457 held-out tokens, labelled honeypots and safe tokens from Ethereum and BSC. Train and test scores are close, so the model isn't overfitting.

## Backtest on X Layer

| | Went bad (252) | Still alive (26) |
| --- | --- | --- |
| **Scam** (blocks) | **222** | **0** |
| **Caution** (warns) | 11 | 11 |
| **Clear** | 19 | 15 |

Method, limits and every token: [docs/BACKTEST.md](docs/BACKTEST.md). Reproducible from `census/`.

## Built on TapeOut

| Piece | How Krisis uses it |
| --- | --- |
| **Own processor** | "Krisis" (`KRIS`), launched from the official processor factory. The chipset has its own fab line. |
| **Circuits with `eval`** | C1, C2 and C4 decide every verdict. Any verdict can be replayed on the processor. |
| **Circuits with `step`** | C3 keeps one latch per deployer, a memory nobody can erase. |
| **TapeSend** | Live on mainnet. The guard holds the C4 NFT and opens its container. Every scam flag posts a public TAP-10 message to the Krisis inbox: a [honeypot flag](https://web3.okx.com/explorer/x-layer/evm/tx/0xd026c406aabdcda2b9ad7ebfcf8c145064d8cb51e3a0cfe7eed3e345c6d1208c) and a [rug flag](https://web3.okx.com/explorer/x-layer/evm/tx/0x8113356a44f6c6be5feec12807892ac39d68f3adf0afdf7580c6f922034982f1). [Read the inbox](https://usekrisis.vercel.app/alerts). |
| **ModelMarket** | Scores submitted detector circuits with `eval` over 457 public test samples onchain. The winner becomes the detector. |
| **DeWEB + TapeKit** | The whole app is published onchain into circuit #1's container and bound to `tape://1.2.501.tape`. Open it at [1-2-501.tapekit.org](https://1-2-501.tapekit.org/). |

## Business

**Free to read, paid to enforce.** Anyone can read a verdict for free, and that's how Krisis spreads. We charge when Krisis stops a bad trade for someone.

| Who pays | For what | Price |
| --- | --- | --- |
| Traders, through wallets and aggregators | `safeSwap`: a buy that reverts on a scam | 0.1% of the trade. Wallets that route through it get a revenue share. |
| AI trading agents | A guarded buy inside the agent's own transaction, no API key | 0.1% per guarded trade |
| Launchpads | Screening every launch, a "Krisis-checked" badge, a place in the feed | 1 to 5 USDT per launch |
| Model authors (they earn) | A better detector | Half of all swap fees go to the champion's author |

**Why not GoPlus or a wallet's built-in scan?** Those are servers. A contract can't call them inside a transaction, and their answers can change without notice. Krisis is a public rule anyone can verify and any contract can enforce.

**Go to market:** X Layer DEXs and launchpads first, then wallets and AI trading agents, then other EVM chains with the same circuits.

## Known limits

- **Caution is noisy.** It warns on 47 of 136 safe test tokens, and on 11 of 26 live tokens in the X Layer backtest. That's why caution never blocks. Scam blocks 12 of 136 safe test tokens (9%), and none of the 26 live X Layer tokens.
- **Trained off X Layer.** The training data is from Ethereum and BSC. The X Layer backtest is its first test here. The next model will be retrained on those labelled X Layer tokens and submitted through ModelMarket.
- **Launch-time checks can't see later changes.** 5 tokens in the backtest became honeypots after launch. C3's deployer mark catches the same deployer's next token.
- **Quiet rugs slip through.** 14 rugs in the backtest had ordinary code and passed the trade sim.
- Only v2 pools against WOKB, plus v3 pools when no v2 pool exists. No launchpad bonding curves yet.
- Not audited.

## Run it

```bash
# contracts: unit tests and X Layer fork tests
cd contracts && forge test

# model: train and check the compiled netlist matches
cd ml && uv run pytest -q && uv run python train.py 12

# app
cd apps/site && pnpm dev
```

## Repository

| Path | What |
| --- | --- |
| `contracts/` | KrisisGuard, FeatureExtractor, TradeSim, ModelMarket, deploy script |
| `packages/bnn2tape/` | Ternary neural net to TapeOut NAND netlist compiler |
| `packages/circuits/` | C1, C3, C4 builders with software references, tested exhaustively |
| `packages/sdk/` | Read-only client: `check`, `alerts`, `isMarked`, and the verdict wording the app uses |
| `packages/mcp/` | MCP server so AI agents can check a token before buying |
| `skills/krisis-guard/` | Agent skill: never buy a scam, ask on risky |
| `ml/` | Dataset, training, exported weights |
| `census/` | The X Layer backtest |
| `apps/site/` | The checker, feed, alerts and market |

## 中文简介

**Krisis：给 X Layer 上每个代币一个判决。**

Krisis 是一个运行在链上的诈骗代币检测器。我们用 2,490 个真实代币训练了一个三值神经网络，把它编译成 NAND 门电路，并通过 TapeOut 流片部署在 X Layer 上。任何钱包、DEX、发射平台或 AI 交易代理都可以在自己的交易中调用它，判断"这个代币是不是陷阱"，而且没有人能悄悄修改答案。

- **X Layer 回测：** 我们按照代币上线 20 秒后的状态检查了 278 个真实 X Layer 代币。Krisis 拦截了 222 个，**这 222 个后来全部变成了貔貅盘或跑路盘；仍然存活的 26 个代币中，一个都没有被误拦。**
- **模型本身提前识别了 11 个跑路盘**，其中 10 个在上线时仍然可以正常卖出，单纯的卖出测试无法发现它们。
- **TapeOut 生态集成：** 自有处理器 `KRIS`，4 个电路（同时使用 `eval` 和 `step`），每次标记诈骗都会通过 TapeSend 发送公开警报（已在主网上线），整个应用托管在链上的 DeWEB（tape://1.2.501.tape），ModelMarket 让任何人提交更好的模型并分享手续费。
- **AI 代理：** 提供只读的 MCP 服务器和 SDK，任何 AI 代理在买入 X Layer 代币之前都可以先调用 Krisis 获取判决，无需私钥。
- **商业模式：** 读取免费，执行收费。受保护的交易收取 0.1% 手续费，发射平台按次付费筛查，冠军模型作者获得一半手续费。
- **判决：** 诈骗（拦截）、注意（只提醒，不拦截）、安全（放行）。
