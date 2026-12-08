# Krisis: Technical Requirements Document

Companion to `docs/PLAN.md` (the what and why). This file is the how: stack, architecture, interfaces, requirements and rules.
Values marked **TBD (Gate 1)** must be confirmed from TapeOut docs, the Telegram, or a fork test. Never guess them in code.

---

## 1. Stack at a glance

| Layer | Choice | Why this, not something else |
|---|---|---|
| Monorepo | **pnpm workspaces**, Node 22 | One install, shared types between compiler, app and scripts. Turborepo is overkill for 5 packages. |
| Contracts | **Solidity + Foundry**, OpenZeppelin | Fastest test loop, native mainnet forking (`anvil --fork-url`), the toolchain every serious TapeOut entry uses. Hardhat is slower and adds JS glue we don't need. |
| Circuits + compiler | **TypeScript** package `bnn2tape` | Runs in Node (CLI, tests) **and** the browser (replay page) from one codebase. Ships to npm as the give-back. |
| Chain access | **viem** | Typed, small, same library in scripts, tests and app. |
| ML | **Python 3.12 + PyTorch (CPU)**, env via **uv** | BNN training needs autograd with a straight-through estimator. The model is tiny, so CPU on a Mac is enough. uv makes the env reproducible in one command. |
| Frontend | **Next.js (App Router) with static export**, TypeScript, Tailwind, **wagmi + viem** | Static export is required: the same build ships to Vercel **and** DeWEB, which can only hold static files. No server code means nothing to break on DeWEB. |
| Backend | **None** | Every read comes from chain via viem. No server, no DB, no API keys at runtime. That is also the product's pitch: nothing offchain to trust. |
| Indexing | **None** (read `Decision` logs with `getLogs`) | Enough at hackathon volume. Shortcut noted in section 9. |
| Hosting | **Vercel** (static) + **DeWEB via TapeKit** | Vercel for speed and a normal URL; DeWEB for the onchain edition. |
| Tests | **forge test** (unit + fork), **vitest** (TS), **pytest** (ML) | One test runner per language, nothing exotic. |
| CI | **GitHub Actions** | Runs all three test suites + the parity check on every push. Judges see green badges. |
| Formatting | **Prettier** (+ `prettier-plugin-solidity`), `forge fmt`, `ruff` | Per Victor's rules. |
| Keys | **Foundry keystore** (`cast wallet import`) | No raw private keys in `.env`, ever. Deploy scripts sign through the keystore. |

## 2. Network facts

| Item | Value |
|---|---|
| Chain | X Layer mainnet, chain id **196** |
| RPC | `https://rpc.xlayer.tech` (add a backup RPC: **TBD**) |
| Explorer | OKX Explorer (X Layer) |
| Gas token | OKB |
| TapeOut processor | OrderGuard `0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355` per other teams, **unverified, TBD (Gate 1)** |
| Processor ABI | `eval(...)`, `step(uint256,bytes,bytes)` per Forgeout, **exact signatures TBD (Gate 1)** |
| Netlist format | TAP-02, **spec TBD (Gate 1)** |
| Max gates per circuit, mint fee | **TBD (Gate 1)** |
| EVM version supported | **TBD (Gate 1)**. Pin `evm_version = "paris"` in `foundry.toml` until confirmed. |
| DEX router for trade simulation and SafeSwap | **TBD (Gate 1)** |

Environments:
- **local**: `anvil --fork-url https://rpc.xlayer.tech`. All development and tests run here against the real processor.
- **mainnet**: final deploy only. There is no point testing on X Layer testnet if TapeOut's processors live on mainnet (confirm in Gate 1).

## 3. Repo layout

```
xlayer-tapeout/
  docs/                 PLAN.md, TRD.md, BUSINESS.md, CIRCUITS.md
  contracts/            Foundry project
    src/                FeatureExtractor.sol, KrisisGuard.sol, ModelMarket.sol
    test/               unit + fork tests
    script/             Deploy.s.sol, Mint.s.sol
  packages/
    bnn2tape/           compiler, netlist evaluator, verify CLI (npm)
    circuits/           C1, C3, C4 hand-built netlists + exhaustive tests
    sdk/                shared ABIs, addresses, feature bit layout, types
  ml/                   uv project: dataset, features, train, export
  apps/site/            Next.js site and app (Check, Feed, Alerts, Market)
  .github/workflows/    ci.yml
```

`packages/sdk` is the single source of truth for addresses, ABIs and the **feature bit layout**. Contracts, compiler, ML and app all read from it, so they can never drift apart.

## 4. Architecture

```mermaid
flowchart TB
    subgraph Offline
      D[ml/ dataset] --> T[train BNN in PyTorch]
      T -->|weights.json| B[bnn2tape compile]
      B -->|TAP-02 netlist| V[bnn2tape verify: local + fork processor]
    end
    subgraph X Layer
      G[KrisisGuard] --> F[FeatureExtractor]
      G --> P[TapeOut processor: C1 C2 C3 C4]
      G --> M[ModelMarket]
      G --> S[TapeSend inbox]
    end
    subgraph Web
      W[Next.js static app] -->|viem reads + wagmi writes| G
      W -->|replay eval in browser| P
    end
    V -->|mint| P
```

## 5. The one rule that makes the model honest: feature parity

**Training features must be computed by the exact same code that runs onchain.** If Python computes "sell tax" one way and Solidity another, the model is trained on a different world than it judges.

How:
1. `FeatureExtractor.sol` is the only feature code.
2. For training, we deploy it on **anvil forks of Ethereum and BSC** (and X Layer) and call it against every labelled token. The output bits are the training data.
3. Per-chain differences (DEX router, wrapped native token) are constructor arguments, nothing else.
4. CI check: a fixed set of tokens must give identical bits from the fork run and from the committed dataset snapshot.

Shortcut: forking other chains needs their archive RPCs. Free public RPCs may rate-limit; budget time for slow extraction, and cache results to `ml/data/features.parquet`.

## 6. Components

### 6.1 `FeatureExtractor.sol`

- `extract(address token) → (uint256 raw, uint32 bits)`
  - Static: scan bytecode via `extcodecopy` for target `PUSH4` selectors and opcodes (`DELEGATECALL`, `SELFDESTRUCT`), code size, `owner()` non-zero.
  - Dynamic: buy then sell through the DEX router inside a call that **always reverts** and returns measured results in the revert data. Nothing persists, no funds move.
  - No pool → dynamic bits zeroed + `noPool` bit set.
- Simulation needs a small amount of the base token to quote. It is pulled inside the reverting call. **Mechanism to confirm on a fork in Gate 1.**

### 6.2 Circuits

| ID | Mode | Inputs | Outputs | Built with |
|---|---|---|---|---|
| C1 Encoder | `eval` | raw values (taxes, size, shares) | bucket bits | hand netlist (comparators) |
| C2 Detector | `eval` | ~32 feature bits | `risky`, `scam`, top-reason bits | `bnn2tape` |
| C3 Deployer Mark | `step` | `flag` bit, deployer key | `marked` | hand netlist (1 LATCH) |
| C4 Verdict | `eval` | C2 outputs, C3 `marked`, `sellFailed` | `safe / risky / scam` (2 bits) | hand netlist |

The exact **bit layout** lives in `packages/sdk/src/layout.ts` and is generated into a Solidity library so both sides use the same positions.

### 6.3 `KrisisGuard.sol`

| Function | Who | Does |
|---|---|---|
| `check(token)` | anyone | extract → C1 → C2 → C3 read → C4 → returns verdict + reason bits. Free. |
| `safeSwap(params)` | anyone | `check`, revert if `scam`, else swap through the router. Takes the fee. |
| `flag(token)` | anyone | if `check` says scam: `step` C3 for the deployer, post to TapeSend, emit event. Idempotent. |
| `setModel(circuitId)` | `ModelMarket` only | swap the C2 socket |

Events: `Decision(token, rawFeatures, bits, verdict, modelId)` so anyone can replay.
Deployer detection: the token's creator address **source TBD** (not readable from EVM state directly; options are a constructor-time registry, the `owner()` value, or an offchain-supplied address that the contract checks against `CREATE`/`CREATE2` derivation).

### 6.4 `ModelMarket.sol`

- `submit(circuitId)`: register a rival C2.
- Scoring: the public test set's feature bits + labels are committed onchain as a hash; the full set lives in the repo. `challenge(circuitId)` runs the rival and the champion over the set **offchain**, and the result is verified by anyone re-running it.
  - Shortcut: fully onchain scoring of a few hundred vectors may be too much gas. Hackathon version: a committee-free rule (owner posts scores, anyone can re-run and dispute). Upgrade: onchain scoring in batches.
- Fee split: designer / protocol, constants in contract, cap on protocol share.

### 6.5 `bnn2tape` (npm)

- `compile weights.json → circuit.tap` (+ gate count, depth)
- `eval circuit.tap --input <bits>` local evaluator
- `verify circuit.tap --vectors v.json [--rpc URL --processor ADDR]` local + real processor, non-zero exit on any mismatch
- Same evaluator compiled for the browser for the replay page.
- `weights.json` schema: `{ layers: [{ in, out, weights: number[][] /* ±1 */, thresholds: number[] }] }`, versioned.

### 6.6 Web app

- Pages: Checker, SafeSwap, Explorer, Model, Market, Alerts.
- Wallet: wagmi with injected connector (OKX Wallet, MetaMask) + WalletConnect. **WalletConnect project id is a build-time public value, not a secret.**
- No server routes, no `next/image` optimisation (not supported in static export), `output: 'export'`.
- Build once, deploy the same `out/` folder to Vercel and DeWEB.

## 7. Requirements

### Functional
| ID | Requirement |
|---|---|
| F1 | `check(token)` returns a verdict and reason bits for any ERC-20 on X Layer. |
| F2 | Tokens with no pool still get a verdict from static features, marked lower confidence. |
| F3 | `safeSwap` reverts for `scam`, proceeds otherwise. |
| F4 | A flagged deployer's next token reads `marked = 1` via C3. |
| F5 | Every decision is replayable in the browser to the same verdict. |
| F6 | A rival model can be submitted and, if it scores higher, take the C2 socket. |
| F7 | Each scam flag appears in the TapeSend inbox (if Gate 1 says TapeSend is usable). |
| F8 | The full app loads from DeWEB. |
| F9 | `npx bnn2tape compile` and `verify` work from a clean machine. |

### Non-functional
| ID | Requirement | Target |
|---|---|---|
| N1 | Parity: Python model vs netlist vs real processor | **100% match** on every test vector, or no mint |
| N2 | Feature parity: training bits vs onchain extractor | 100% on the CI token set |
| N3 | Gas per `check` | **TBD after Gate 1**, must stay cheap enough to call inside a swap |
| N4 | Simulation safety | Never leaves state changes or moves funds (fork test asserts balances unchanged) |
| N5 | Model quality | Publish precision and recall on a held-out set, honest, including misses |
| N6 | App | Works on a phone, loads with no wallet connected, every number links to the chain |
| N7 | Secrets | No private key, API key or RPC secret in the repo or the client bundle |

## 8. Security

- Guard holds no user funds between calls. `safeSwap` uses `SafeERC20`, exact approvals, reentrancy guard, slippage limit from the user.
- Simulation always reverts; tested.
- `setModel` callable only by `ModelMarket`; market rules immutable after deploy (or behind a timelock if we must keep an owner, stated in README).
- Deploy and mint scripts are dry-run by default, sign via Foundry keystore, require `--broadcast` and a typed confirmation with chain id and total cost. Set an OKB budget before running.
- Known trust points written in the README: owner-posted market scores (hackathon shortcut), deployer address source, single RPC.

## 9. Shortcuts we accept (and when to upgrade)

| Shortcut | Upgrade when |
|---|---|
| `getLogs` instead of an indexer | Explorer slows down; move to Ponder or a subgraph |
| Owner-posted model scores, anyone can re-run | Onchain batch scoring fits gas budget |
| One RPC (+ one backup) | Real traffic |
| Static features only for tokens with no pool | Add pool-creation watching |

## 10. CI

On every push:
1. `forge fmt --check`, `forge test` (unit), `forge test --fork-url $XLAYER_RPC` (fork)
2. `pnpm -r test` (vitest: compiler, circuits exhaustive tests)
3. `uv run pytest` (ML: training reproducible from a fixed seed, export schema valid)
4. Parity job: model → `bnn2tape compile` → `bnn2tape verify` against a fork processor
5. `pnpm --filter web build` (static export must succeed)

## 11. Open technical questions (Gate 1)

1. Processor ABI, input/output encoding, gate limit, eval and step gas.
2. TAP-02 spec and the official reference evaluator.
3. Mint fee and mint flow.
4. TapeSend contract interface.
5. DeWEB upload flow and storage limit.
6. What launching our own processor takes.
7. X Layer EVM version (for `evm_version`), a backup RPC.
8. Main X Layer DEX router.
9. How to get a token's deployer address reliably.
10. Public labelled scam-token dataset.
