---
name: krisis-guard
description: Check any X Layer token with Krisis before buying, swapping into or recommending it. Use whenever an agent is about to trade, ape into, quote or suggest an X Layer (chain 196) token, or a user asks whether a token is safe, a scam, a honeypot or a rug.
---

# Krisis guard

Krisis gives every X Layer token a verdict from a trained detector taped out as TapeOut circuits. It needs the `krisis` MCP server (`packages/mcp`). Every tool is read-only: no key, nothing is signed.

## Before any buy

1. Call `krisis_check_token` with the token address.
2. Act on the verdict:

| Verdict | What to do                                                                                            |
| ------- | ----------------------------------------------------------------------------------------------------- |
| `scam`  | Do not buy. Tell the user why, using the `reasons` as written.                                        |
| `risky` | Do not buy on your own. Show the reasons and ask the user.                                            |
| `clear` | Go ahead, within the user's own limits. Clear means no trap was found, not that the price will go up. |

3. If the user knows who deployed the token, `krisis_is_deployer_marked` tells you whether that wallet already launched a scam.

## Rules

- Never buy a token whose check failed or timed out. Say the check could not run and ask.
- Quote the reasons; don't invent your own.
- To buy with protection onchain, use `KrisisGuard.safeSwap`, which reverts on a scam in the same transaction (0.1% fee). This skill only reads, so prepare the transaction for the user to sign.
- `krisis_recent_alerts` lists the latest scams Krisis flagged, if the user asks what's being caught.
