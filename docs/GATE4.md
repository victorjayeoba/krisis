# Gate 4 plan: the full build, nothing cut

Goal: every line of the 10/10 TapeOut section in PLAN.md shipped, on mainnet, in one app.

## What research settled today

| Piece | Status on X Layer | How we use it |
| --- | --- | --- |
| **TapeSend** hub `0xe61A…25ee` | Proxy and 12.9 KB implementation are deployed. `endpointOf` answers with chain 196. **Zero messages sent so far.** README still says "planned". | `send(processor, tokenId, to, ref, payload)` works when the caller owns the circuit NFT and its container is opened. The guard will own the C4 NFT, so every scam flag becomes an onchain alert. Tripwire could be the first app to use TapeSend on X Layer. |
| **DeWEB / TapeKit** | Live. SiteRegistry `0xd6EF…ADB6`, ContainerOpener `0x536a…0106`, DomainBinding `0x6880…66f9`. 24,000-byte chunks, relative paths only. | The full app gets published into the C4 circuit's container and gets a `tape://` name and a `*.tapekit.org` gateway URL. An Apache-2.0 publisher script exists in `.ref/tapeout-forge`; we credit it or write a small viem version. |
| **Processor factory** `0x1f09…0761` | 478 processors exist, but the creation ABI is not documented. | Decode a real creation transaction onchain to learn the ABI, then launch our own "Tripwire" processor. If that fails, ask in Telegram. |
| **FabX** | Proof-of-Design mining on processor `0x87bf…f9a6`. | No clear fit for a detector. Mention it in the README, no fake claim. |
| **TapeCode** | Nothing found anywhere. | Ask in Telegram what it is. |

## Status: A (contracts) done, fork-tested

| Piece | Result on the X Layer fork |
| --- | --- |
| Own processor | `createCPU("Tripwire", "TRIP", …, 100000, 0)` on the official factory. Fee: 0.1 BEM. Transistors are near free (0.01 BEM per mint call). Taping out all four circuits now costs **0.0052 OKB**, down from 0.17. |
| TapeSend alerts | The guard holds the C4 NFT, opens its container (0.08 OKB, permissionless), and every `flag` posts a public TAP-10 v2 message to the live hub. The test reads back the message text. |
| Deployer proof | `checkWithCreator` / `flag(token, creator, nonce)` recompute the CREATE address. A scammer who renounces ownership is still caught on their next token. A wrong proof reverts. |
| ModelMarket | 457 public test samples onchain. The seed detector scores 815/914. An always-safe model scores 272 and is rejected. Wrong-shape circuits are refused. A full benchmark is about 1.44B gas (about 0.029 OKB), run in blocks of 40 samples. |
| SafeSwap fee | 0.1%: half to the champion model's author, half to the treasury. The guard keeps nothing. |
| Deploy rehearsal | One script does everything: processor, circuits, contracts, alerts, market, and crowning the seed. Total **0.089 OKB + 0.12 BEM** (about 0.1 OKB all in). |

Tests: 24 Foundry (14 end to end on the fork), 6 TypeScript, 2 Python. All pass.

New mainnet need: **0.12 BEM** in the deploy wallet. BEM trades on the UniV3 BEM/WOKB 1% pool (`0x2CcF…9f7A`), about 0.09 OKB per BEM, so 0.12 BEM is about 0.011 OKB. Buy it in OKX Wallet's X Layer swap.

## Build list, in order

### A. Contracts (fork-tested first)

1. **Real deployer proof.** `flag(token, deployer, nonce)` checks that `token` is the CREATE address of `deployer` at `nonce`. That's real onchain proof of who deployed it, so we stop marking whoever `owner()` says. Renounced tokens no longer escape. Tokens launched from a factory fall back to `owner()`.
2. **TapeSend alerts.** The guard holds the C4 NFT, with its container opened. `flag` also calls `hub.send` to a public Tripwire alert endpoint, with payload = token, deployer, verdict bits and block.
3. **ModelMarket.** Anyone submits a detector circuit id. The contract scores it onchain with `cpu.eval` over a public labelled test set, in chunks to stay under the gas limit. If it beats the current champion, it becomes the guard's detector, and its author earns a share of SafeSwap fees. This replaces the owner-only `setDetector`.
4. **SafeSwap fee.** 0.1% of each swap, split between the champion model's author and the treasury. This is the business model in code.
5. **Own processor.** Tape out C1 to C4 on a Tripwire processor launched from the official factory, so the chipset has its own fab line.

### B. Data and model

6. **Retrain with recent X Layer tokens.** Run FeatureExtractor on real X Layer launches plus known-good tokens, to cut the 12/136 false positives. The new champion goes through ModelMarket, which shows the market working.

### C. Product

7. **Checker app** (Next.js static export, wagmi + viem, our own design rules). Pages:
   - **Check**: paste a token, get a verdict and every circuit's input and output bits.
   - **Chip**: the network drawn as gates, with a replay of any past decision on the processor.
   - **Feed**: live verdicts on new launches, read from `Decision` events.
   - **Alerts**: the TapeSend inbox.
   - **Market**: leaderboard, submit a model.
   - **SafeSwap**.
8. **Watcher.** A script that spots new pairs on Potato and UniV2, runs `check`, and calls `flag` on scams. Signs only through a keystore.
9. **DeWEB edition.** The same static build published to the C4 container and bound to a `tape://` name.

### D. Give-back and ship

10. **bnn2tape on npm.** CLI plus library, with a README. You publish it from your npm account.
11. **README, BUSINESS.md, 2:30 video script, submission form text.**

## Mainnet budget (rough)

| Item | OKB |
| --- | --- |
| Own processor + circuits | 0.0052 OKB + 0.12 BEM |
| Container open | 0.08 |
| Market seed benchmark | about 0.03 |
| TradeSim float + gas | about 0.003 |
| DeWEB site writes and name | about 0.02 to 0.05 |
| **Total** | **about 0.15 OKB + 0.12 BEM** |

## Things only you can do

- Fund the deploy wallet (whenever you're ready, before mainnet steps).
- Ask in Telegram: what TapeCode is, the processor launch ABI and fee, whether TapeSend on X Layer is meant to be used yet, and whether the Dec 7 deadline is final.
- Publish bnn2tape to npm.
- Record the video.
