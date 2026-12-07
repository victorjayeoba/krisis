# Plan: repo rename, positioning and README

Three jobs, in this order. Nothing here is done yet. Each needs your "go".

## 1. Rename the GitHub repo

| Step | What | Notes |
| --- | --- | --- |
| 1 | `gh repo rename krisis` on `victorjayeoba/tripwire` | `victorjayeoba/krisis` is free (checked). GitHub redirects the old URL, so nothing already shared breaks. |
| 2 | Point the local remote at the new URL | `git remote set-url origin https://github.com/victorjayeoba/krisis.git` |
| 3 | New description and topics | Description: the one-liner from section 2. Topics: `x-layer`, `tapeout`, `okx`, `scam-detection`, `honeypot`, `rug-pull`, `neural-network`, `logic-gates`, `solidity`, `foundry` |
| 4 | Homepage URL | Set once the Vercel URL exists |

Stays as is: the local folder `~/dev/hack/xlayer-tapeout` (your memory points at it) and the keystore name `tripwire-deployer`.

Public or private: it's private now. Judges need to read it, so it must go public before you submit. Before that, strip `apps/site/public/saved` of Sphere's tracking-pixel script (see section 5).

## 2. Positioning: replace "AI scam-token detector"

"AI scam-token detector" is weak for two reasons. Every rival says "AI", and it describes a category, not what's special. What's special is that **the verdict is computed onchain by a circuit, and the same contract can block the trade.** That makes it a firewall, not a detector.

**Pick:**

> **Krisis: the onchain scam firewall for X Layer**
>
> *A neural net cast into 1,609 logic gates that judges every token before you swap.*

Why this one:

- **"Firewall"** is true and concrete. `KrisisGuard.safeSwap` refuses to trade a token the circuit calls a scam, and `flag` marks the deployer so their next token starts suspect. A detector only warns.
- **"1,609 logic gates"** is a number no rival can copy. C1 175 + C2 1,389 + C3 5 (+1 latch) + C4 40 NANDs, from the build manifest.
- **"Before you swap"** names the moment it matters to a user.

Other options I weighed:

| Line | Verdict |
| --- | --- |
| "A rug-pull detector cast in logic gates" | Vivid, but "detector" undersells the blocking |
| "The scam check no one can fake" | Strong on trust, vague on what it does |
| "Know it's a rug before you buy" | Good video line, too consumer for the repo title |
| "Onchain honeypot scanner" | Too narrow: honeypots are 1 of 4 signals |

Use the others where they fit: "Know it's a rug before you buy" opens the video, and "Free to ask, paid to protect" goes in the business section.

**Fix before the README ships:** the site still says "Scam detection for…" in the hero and "Risky" as a verdict. The win plan already renames Risky to "Caution". Align the hero sub to the firewall line so the site, repo and video say one thing.

## 3. README structure

Follows your showcase style (Sovereign as the model) plus what the top-scored rivals put in front of judges (see `WIN-PLAN.md` §1). Judges skim, so the first screen has to answer "what, does it work, can I try it".

`[ASSET: …]` marks a picture, video or number we don't have yet.

| # | Section | Content | Status |
| --- | --- | --- | --- |
| 1 | **Centered header** | Logo, `# Krisis`, `### onchain scam firewall` hook, 2-line intro, badges (X Layer, TapeOut, Solidity, Foundry, Next.js, hackathon), bold **▶ Live app** and **▶ Video** links | Logo ready. `[ASSET: live URL]` `[ASSET: video URL]` |
| 2 | **Try it in one minute** | Table: Live app, Video, DeWEB edition, "paste this scam token" with a real address. No wallet needed. | `[ASSET: mainnet token addresses]` |
| 3 | **Hero screenshot** | Full-width: the Check page showing a Scam verdict with reasons | `[ASSET: screenshot after mainnet]` |
| 4 | **The headline number** | Census: "Krisis read the last N tokens launched on X Layer and flagged K. R of those rugged." | `[ASSET: census result]` (in progress, uncommitted `census/`) |
| 5 | **The problem** | Rugs and honeypots on X Layer launchpads. Why a warning from a server isn't enough: you have to trust it, and a contract can't call it. | Write |
| 6 | **How a token gets judged** | Mermaid flowchart: token → FeatureExtractor (reads bytecode) + TradeSim (test buy and sell) + deployer latch → C1 features → C2 model → C3 deployer mark → C4 verdict → Scam / Caution / Clear | Write from code |
| 7 | **The hard part: a neural net made of NAND gates** | The deep-dive. Ternary net trained in NumPy, compiled by `bnn2tape` into 1,389 NANDs, taped out on our own processor. Parity check 2,490 / 2,490 tokens. Scores on 457 held-out tokens: scam precision 96%, recall 89%; risky recall 98%. Sequence diagram of one `check()` call. | Numbers verified from `data.json` and `GATE2.md` |
| 8 | **What it uses from TapeOut** | Table: own processor "Krisis/KRIS", 4 circuits, TapeSend alerts, deployer latch (C3), ModelMarket, DeWEB. Each row links the mainnet address. | `[ASSET: mainnet addresses, circuit IDs]` |
| 9 | **Screenshots grid** | 2-col table: Feed, Alerts, Market, the 7 landing panels. Each caption says what's on screen. | `[ASSET: 4 to 6 screenshots]` |
| 10 | **The model market** | Anyone tapes out a better detector. The contract scores it onchain against the public test set, and the champion earns from SafeSwap fees. Current champion 815 / 914. | Verify after mainnet |
| 11 | **What happened on mainnet** | Table of real `flag` txs and TapeSend alerts with explorer links | `[ASSET: tx hashes]` |
| 12 | **Who pays** | Free to ask (`check` is an `eth_call`). Paid to protect: SafeSwap fee for wallets and bots, per-launch screening for launchpads. | From `WIN-PLAN.md` §6 |
| 13 | **Known limits** | Trained on Ethereum tokens (Trapdoor dataset), not yet retrained on X Layer. Only V2-style and listed venues are trade-tested. A clean token can still rug later. | Write, stated plainly |
| 14 | **Tech stack** | `| Layer | Technology |`, versions from the lockfile | Verify |
| 15 | **Project structure** | Annotated tree. ★ on `KrisisGuard.sol` and `packages/circuits` | Write |
| 16 | **Run it yourself** | Prereqs (pnpm, Foundry, Python/uv), `pnpm i`, fork setup, `forge test`, site dev | Commands exist, verify on a clean clone |
| 17 | **Built during the event** | What existed before (nothing) and what was built, with dates from git | From git log |
| 18 | **中文摘要** | 6 to 8 line Chinese summary for the OKX and TapeOut team | Write |
| 19 | **Roadmap** | npm `bnn2tape`, watcher bot, retrain on X Layer data, SafeSwap UI, MCP tool | From `WIN-PLAN.md` |
| 20 | **Footer** | Built by Victor Jayeoba for OKX X Layer TapeOut, Dec 2026 | Write |

Diagrams are mermaid, so they need no image files. Colours follow the site: dark fills, green `#99ff4b`, scam red `#ff6b5e`.

## 4. Asset shot list

Each one waits on the mainnet deploy unless marked.

| Asset | Where it goes | How |
| --- | --- | --- |
| Check page, Scam verdict | Hero (§3) | Screenshot at 1440 wide, real scam token |
| Check page, Clear verdict (USD₮0) | Grid | Same |
| Landing hero with globe | Grid | Can take now from the fork |
| Feed, Alerts, Market | Grid | After a few real `flag` txs |
| Video thumbnail + link | Header, Try-it table | You record, YouTube |
| Census chart | §4 | Mermaid bar chart or a table, from `census/` output |

Screenshots go in `docs/readme/` in the repo. Your portfolio page for Krisis doesn't exist yet, so there are no Cloudinary links to reuse.

## 5. Before the repo goes public

- Remove the third-party tracking-pixel code from `apps/site/public/saved` (it came with the saved page).
- Check no private key, keystore or `.env` is in git history (the earlier scan found none).
- Add a `LICENSE` (MIT, like your other repos).

## Order of work

1. Rename the repo and set topics (2 min, needs your go).
2. Write the README skeleton now with every section and `[ASSET]` gaps, all numbers verified against the code.
3. Align the site hero and "Risky" → "Caution" to the new line.
4. After the mainnet deploy: fill addresses, tx links, screenshots and the census number.
5. After the video: add the link and thumbnail, then make the repo public.
