# Gate 2 result: GO (with known limits)

Date: 2026-12-03. The model works, compiles to a small circuit, and the circuit, the Python model and the real TapeOut processor all agree.

## Headline numbers (held-out test set, 457 tokens never seen in training)

| Output    | Precision | Recall  | Meaning                                                   |
| --------- | --------- | ------- | --------------------------------------------------------- |
| **risky** | 87%       | **98%** | Catches 315 of 321 scams. Some safe tokens get a warning. |
| **scam**  | **96%**   | 89%     | When it says scam, it is right 96% of the time.           |

Train scores are close to test (risky 90% / 97%, scam 97% / 89%), so the model is not overfitting.

By scam type on the test set:

| Type (Trapdoor label)                         | Flagged scam           | Flagged risky only | Missed   |
| --------------------------------------------- | ---------------------- | ------------------ | -------- |
| Honeypot-style (`conditional_asserting`, 292) | 260                    | 26                 | 6        |
| Fee manipulation (28)                         | 26                     | 2                  | 0        |
| Numerical (1)                                 | 1                      | 0                  | 0        |
| **Safe (136)**                                | 12 wrongly called scam | 35 warned          | 89 clear |

## The circuit

|                                        |                                                                   |
| -------------------------------------- | ----------------------------------------------------------------- |
| Model                                  | 21 inputs → 12 hidden → 2 outputs, ternary weights (205 non-zero) |
| Gates                                  | **1,389** (C2), plus C1 175 and C4 40                             |
| Mint cost at OrderGuard prices         | **0.14 OKB** for C2                                               |
| Parity, model vs compiled netlist      | **2,490 / 2,490** tokens match                                    |
| Parity, model vs real processor (fork) | **0 mismatches** over 60 real token vectors                       |
| Gas per `eval`                         | ~3.2M (≈ 0.00006 OKB)                                             |

## What changed during Gate 2 (and why)

| Change                                                                           | Why                                                                                                                                                                                             |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Model sees **code features only**; trade-sim results became hard rules in **C4** | Historical scam pools are drained, so their buy/sell results would be fake training data. C4 calls a token a scam if it can be bought but not sold, or has a 50%+ tax, whatever the model says. |
| **Ternary weights** (+1 / 0 / −1) instead of binary                              | With ±1 only, every neuron had to count every input and the model caught only ~50% of scams. A 0 lets a neuron ignore an input. Recall went from 52% to 98%, and gates dropped.                 |
| Trainer in **numpy**, no PyTorch                                                 | The PyTorch download stalled. The network is tiny, so 60 lines of numpy do the job with one light dependency.                                                                                   |
| TradeSim supports **v2-style routers** (PotatoSwap, Uniswap V2)                  | Most X Layer scam tokens launch on v2 pairs. Tested: real pair clean, honeypot cannot sell, 30% sell tax measured.                                                                              |
| Simulation **gas-capped at 3M**                                                  | A hostile token cannot burn the caller's gas.                                                                                                                                                   |

## Data

- 1,859 scam + 630 safe ERC-20s from the Trapdoor dataset (arXiv 2309.04700), Ethereum. Features computed by our real `FeatureExtractor` on an Ethereum fork: 2,490 rows, 0 failures.
- Split: stable hash of the token address, 80% train / 20% test.
- The CSVs have no license file: kept out of git (`ml/data/` is ignored), cite the paper.
- Full research notes: `docs/DATA-RESEARCH.md`.

## Known limits (say these out loud in the README and video)

1. **Old data.** Labels are 2020 to 2022 Ethereum tokens. X Layer in 2026 may look different. Next step: run it on real X Layer launches (the research found a bot that launches a token every ~67 minutes) and hand-check.
2. **Safe set is small and famous** (630 well-known tokens). 12 of 136 safe test tokens were called scam. Adding recent, ordinary safe tokens should cut false accusations.
3. **Proxies.** For a proxy token we only see the proxy's code. It shows as `delegatecall`, not the logic behind it.
4. The two outputs share one label; "risky" is just the recall-tuned head, not a separate ground truth.

None of these block the build. C4's hard trade rules catch live honeypots and extreme taxes regardless of the model.

## How to reproduce

```bash
anvil --fork-url https://ethereum-rpc.publicnode.com --port 8546
cd packages/circuits && pnpm exec tsx scripts/extract.ts http://127.0.0.1:8546 ethereum
pnpm exec tsx scripts/vectors.ts
cd ../../ml && uv run pytest -q && uv run python train.py 12
cd ../packages/bnn2tape && pnpm exec tsx scripts/verify.ts ../../ml/weights.json ../../ml/data/preds.json
```
