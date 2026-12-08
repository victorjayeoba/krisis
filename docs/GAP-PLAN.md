# Plan: close the three gaps the new leaders exposed

Stamp, Atropyle, Lingxi, Kedgeline and Shroud all have these three things. We have half of each.

| Gap | Now | Done looks like | Effort |
| --- | --- | --- | --- |
| 1. Check it yourself | One `cast call` (C2 on sample 50) | Six copy-paste commands a judge can run with no key, no clone, no account | 20 min |
| 2. Judging criteria map | A "For judges" section with facts and tx links | A five-row table: each criterion, then where the proof is | 15 min |
| 3. AI agent kit | `packages/sdk` only holds bit layouts, and the README never mentions it | An SDK with `check(token)`, an MCP server any agent can add in one line, and a README section | 2 h |

Order: 1 and 2 first (README only, no risk), then 3.

## 1. Check it yourself

A new README section under "For judges", every command read-only against `https://rpc.xlayer.tech`:

| # | What it proves | Command |
| --- | --- | --- |
| 1 | The guard calls a real rug a scam, live | `cast call <KrisisGuard> 'check(address)' 0xbc0b…1111`, decoded to `scam: true` and its reasons |
| 2 | The trained model runs on our processor | The existing `eval(2, 0x80c31e)` call, which returns `0x03` |
| 3 | The circuits belong to the guard and our deployer | `ownerOf(1..4)` on the circuits contract |
| 4 | Scam alerts really went out through TapeSend | `inboxCount(<alert inbox>)` on the TapeSend hub, which returns 5 |
| 5 | Flagged deployers stay marked | `isMarked(<deployer of a flagged token>)`, which returns `true` |
| 6 | The model market crowned the seed model | `championId()` and `championScore()` on ModelMarket, which return 815 |

Each line gets the expected answer as a comment, so a judge sees right away that it matched.

**How:**
- Run all six against mainnet first, and only add a command whose answer I've seen.
- If `check()` returns a raw tuple that's hard to read, show the `cast call --json` output, or decode only the `scam` and `risky` fields.

**Also:** add a "What it cost" line: the total OKB we spent on deploys, tape-outs, flags and DeWEB. I'll add up the deployer wallet's gas fees from its transaction list. Stamp's "$11.39 to build all of it" lands well with judges.

## 2. Judging criteria map

One table near the top of the README, linking to sections and files that already exist:

| Criterion | Where to look |
| --- | --- |
| User value and business | The problem (278 tokens, 9 in 10 bad), the Business section and its three payers, `docs/BACKTEST.md` |
| Innovation | Our firsts: a trained neural net taped out as 1,389 NAND gates, `packages/bnn2tape` |
| Ecosystem integration | Own processor `KRIS`, 4 circuits, TapeSend alerts live, DeWEB `tape://1.2.501.tape`, the model market |
| Readiness and UX | Live app, the "check it yourself" commands, tests (contracts, model, app) |
| Demo video | The YouTube link, plus the v2 mainnet cut |

Same in the 中文简介, one line per row.

## 3. AI agent kit

The goal: any AI agent can ask Krisis "is this token a scam?" before it buys, with no key and no wallet.

**a. The SDK (`packages/sdk`)**
- Add `src/client.ts` with read-only functions that use viem, which the site already depends on:
  - `check(token)`: runs `KrisisGuard.check` as an `eth_call` and returns `{ verdict: "clear" | "caution" | "scam", reasons: string[], report }`
  - `alerts(n)`: the latest TapeSend scam alerts, reusing the `inboxPage` reader from the site
  - `isMarked(deployer)`
- Move the reason wording the site uses ("can block wallets from moving tokens", ...) into the SDK, so the site, the MCP server and the README all say the same thing.
- Point the site at the SDK instead of its own copies, so there's one source of truth.

**b. The MCP server (`packages/mcp`)**
- A small stdio server using `@modelcontextprotocol/sdk`, with three tools:
  - `krisis_check_token(token)`
  - `krisis_recent_alerts(limit)`
  - `krisis_is_deployer_marked(address)`
- Read-only: no private key, nothing signs or sends. The README says so, the way Atropyle does.
- One line to add it to Claude Code or any MCP client:
  `claude mcp add krisis -- npx tsx packages/mcp/src/index.ts`
- An Agent Skill file (`skills/krisis-guard/SKILL.md`): "before buying any X Layer token, call `krisis_check_token`; refuse on scam, ask on caution".

**c. Proof it works**
- A test that runs `check` on the rug, the honeypot and USDT0 against mainnet, expecting scam, scam and clear.
- A short transcript in the README: an agent asked to buy the rug token calls the tool and refuses.

**d. README section "For AI agents"**
- The three tools, the one-line install, and the guarded buy (`safeSwap`) for agents that do want to trade.

## What I'll check before calling it done

- Every command in section 1 is run against mainnet, and its real answer is pasted in.
- The SDK test passes against mainnet, the site still builds, and its verdicts haven't changed.
- The MCP server is added to Claude Code here, and a real `krisis_check_token` call returns Scam for the rug.

## What this doesn't cover

- **Outside users,** the biggest gap. That one needs people, not code. I'll write a separate one-page how-to for friends and traders.
- **The judged version is frozen at the deadline.** These changes strengthen the posts, the finale pitch and anyone who opens the repo later.

## Needs from you

Nothing for 1 and 2. For 3, nothing either: no keys, no OKB, since every call is read-only.
