# Polish plan: make Krisis feel fast

**Goal:** a judge opens any page and sees real data within about 3 seconds. Today the hero takes 30+ seconds, and Feed and Alerts take 15 to 40.

**Root cause, all three:** the public X Layer RPC throttles bursts of requests, and every page waits until all of its data has loaded before showing anything. Fix both: send fewer requests at once, and show each result the moment it arrives.

## 1. Hero cards stuck on "Checking a token…"

File: `apps/site/src/motion/globe.ts`

**Now:** `load()` scans the guard's Decision events, then checks up to 8 tokens at once. Each check is a heavy `eth_call` (about 7M gas). The cards keep showing "Checking a token…" until all 8 finish, and if the RPC throttles, they never update.

**Change:**

| Step | What | Why |
| --- | --- | --- |
| a | Start with a fixed list of 5 tokens: the rug, the honeypot, the live launch, USD₮0 and WOKB | No log scan before the first card, and every judge sees one of each verdict: scam, clear, no pool |
| b | Check them 2 at a time, not all at once | Stays under the RPC rate limit, so checks stop failing |
| c | Swap the "Checking" card out as soon as the first token resolves, then add the rest as they land | First real card in about 3 seconds instead of 30+ |
| d | Add tokens from the Feed (Decision events) afterwards, in the background | Keeps the hero live without blocking the first cards |

The cards stay real: every verdict is still computed live by the circuits. Nothing is hard-coded except which tokens to check first.

## 2. Feed and Alerts show nothing for 15 to 40 seconds

Files: `apps/site/src/lib/chain.ts` (`scanBack`), `apps/site/src/lib/events.ts`, `feed/page.tsx`, `alerts/page.tsx`, `apps/site/src/lib/useLoad.ts`

**Now:** `scanBack` walks back from the latest block in 100-block windows, 5 at a time, until it reaches the deploy block. It returns only when the whole walk is done, and the page shows nothing until then. The chain adds about 1 block a second, so the walk gets longer every day.

**Change:**

| Step | What | Why |
| --- | --- | --- |
| a | `scanBack` takes an `onRows` callback and calls it after every round with what it has found so far | The page can render rows as they come in |
| b | Feed and Alerts render those rows straight away, newest first | The newest flags (ours, from block 77,916,5xx) show in the first round, in about 3 seconds |
| c | The scan keeps going in the background until the deploy block, then stops | The list ends complete, same as today |

`useLoad` stays as it is for the Market page, which is a few single reads and already fast.

## 3. Loading text that says nothing

**Now:** "Reading the TapeSend inbox." sits there with no sign of progress.

**Change:** while the scan runs, show a small line under the list:

> Scanning X Layer: block 77,916,200 of 77,917,400 (40%)

It disappears when the scan reaches the deploy block. A judge sees the page is working, not broken.

## 4. Ship it

1. `npx tsc --noEmit` and a local run on mainnet data: hero, Feed, Alerts.
2. Time each page from load to first real data. Target: 3 seconds or less.
3. Commit as Victor, push (with your OK), and Vercel redeploys.
4. Rebuild the static export and re-publish DeWEB. The script only re-uploads files that changed, so it costs a few cents of OKB. You type your password once.
5. Check both sites in a real browser.

## Not in this plan

- An indexer or backend cache. It would make pages instant, but it's a new service to run. The fixes above get us to about 3 seconds with no new parts.
- Any change to the contracts or circuits.

**Time:** about 30 to 45 minutes, plus the DeWEB re-publish.
