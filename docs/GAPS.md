# Gaps against WIN-PLAN, 20:20 UTC

3h40m left. WIN-PLAN's 21:00 cutoff for the mainnet deploy is 40 minutes away.

## Status

| Piece | WIN-PLAN needs | Now | Gap |
| --- | --- | --- | --- |
| Mainnet deploy | Contracts + 4 circuits on X Layer | Fork only, wallet at 0 OKB | **Blocker.** Fund 0.1 OKB + 0.12 BEM, then deploy |
| New name | Distinct from TripWire | **Done: Krisis**, including the processor name (`KRIS`) in `Deploy.s.sol` | Deploy with the new name |
| Check page | Live, mainnet, no wallet | Done on the fork, in the site design | Sync to mainnet after deploy |
| Feed / Alerts / Market | Read-only, real data | Done on the fork | Need real mainnet `flag` txs to fill them |
| Try a scam | Preset scam + safe tokens, one click | Only USD₮0 and WOKB presets | Add scam presets once real X Layer scams are known (census) |
| Chip replay | Re-run a verdict on the processor | "Replay on the processor" on Check | Good enough. A gate-by-gate page is a cut |
| Caution vs scam | "risky" shown as caution, amber, never a block | Labeled "Risky" | 2-line rename |
| X Layer census | Real number from X Layer | Not started | Script on a fork, ~1h. Fallback: test-set numbers stated plainly |
| Hosting | Live URL | Local only | Vercel, ~10 min once you're logged in |
| DeWEB edition | `tapekit.org` URL | Not started | Drop if the deploy misses 21:00 |
| README + 中文 | Judge-first, limits, business | Gate notes only | ~45 min |
| Video | 2:30, real scam caught | None | Worth 7 to 9 points alone. Recording starts 22:15 no matter what |
| Form | All fields | Paused | Handles, team size, video link, addresses |

## What moves the score most, in order

1. Mainnet deploy (readiness goes from 3 to 8).
2. Video (0 to 8).
3. Live URL + README.
4. Census number (the one thing no rival has at our depth).

Everything else is polish.

## New name

Chosen: **Krisis** (Greek κρίσις, "judgment, the deciding moment"). Tagline: *"Krisis: a verdict on every X Layer token."*

- Our output is a verdict, and krisis is the Greek word for one. It is also the root of "critic".
- No clash among the rival entries, and no crypto project found by that name.
- Processor ticker: `KRIS`.

## Rename scope (~20 min, all text)

- `Deploy.s.sol` processor name and ticker, then the guard's alert text ("Krisis: scam token…").
- Site: `copy.mjs` (every "Krisis"), the logo wordmark, the app pages, the page title.
- The logo mark stays. The wire-with-a-dip still reads as a test line.
- Docs and README use the new name. The repo can be renamed on GitHub later, and links redirect.
