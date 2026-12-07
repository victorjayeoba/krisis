# Krisis X profile

Every number here comes from docs/BACKTEST.md and the README. Don't round them or change them.

**Name:** Krisis | Onchain scam firewall

**Handle:** @usekrisis (backup: @krisis_xyz)

**Bio** (160 of 160 characters):

```
Onchain scam firewall for X Layer. Neural net as 1,609 NAND gates on TapeOut. Backtest: 222/222 blocks went bad, 0/26 false blocks. Free to read, 0.1% to block.
```

**Location:** X Layer, chain 196

**Website:** usekrisis.vercel.app

**Profile photo:** docs/brand/krisis-logo-1024.png

**Header image:** dark background (#0d0e0d), three numbers in a row: "222 / 222 blocked went bad", "0 / 26 false blocks", "1,609 NAND gates". Logo on the right. No gradients.

## Pinned thread

Every post is under 280 characters, so it works without X Premium.

**1/6** (attach the demo video)

```
We backtested 278 tokens launched on X Layer.

252 are now honeypots or rugs.

Krisis blocked 222 of them, checking each one as it was 20 seconds after launch.

Every token it blocked went bad. Of the 26 still alive, it blocked 0. 🧵
```

**2/6** The machine

```
The detector is a ternary neural net: 21 inputs, 2 outputs.

We compiled it into 1,389 NAND gates and taped it out on TapeOut. The full chipset is 4 circuits, 1,609 NAND gates and 1 latch.

No server. The verdict is computed onchain.
```

**3/6** The model

```
Trained and tested on 2,490 labeled tokens (2,033 train, 457 held out).

On the held-out set:
Scam: 96% precision, 89% recall
Caution: 87% precision, 98% recall

Anyone can replay any verdict on the processor and get the same answer.
```

**4/6** Why it beats a sell test

```
A honeypot checker asks one question: can I sell right now?

10 tokens in our backtest passed that test at launch and rugged anyway. Krisis flagged them from their code: blacklist, trading switch, wallet limits, owner still in control.
```

**5/6** The business

```
Free to read, paid to enforce.

Wallets and AI agents: 0.1% per guarded swap that reverts on a scam
Launchpads: pay per launch for a Krisis-checked badge
Model authors: beat the champion detector and earn 50% of the fees
```

**6/6** Proof it works

```
25 Foundry tests. Circuits checked gate for gate on 60 vectors against the live processor. Every scam flagged goes out as a public TapeSend alert.

Try a token: usekrisis.vercel.app
Code: github.com/victorjayeoba/krisis

#XLayer #TapeOut @XLayerOfficial
```

## Posts for the week

**The number**

```
9 in 10 tokens launched on X Layer in our sample are now honeypots or rugs.

216 honeypots. 36 rugs. 26 still alive.

That's 278 tokens, each traced from its launch block to today.
```

**For builders**

```
Krisis is a contract, not a website.

One call inside your swap: krisis.check(token). It returns clear, caution or scam.

Scam reverts the swap. Caution is a warning, not a block. Works for wallets, launchpads and AI trading agents.
```

**The model market**

```
Think you can build a better scam detector?

Train it, compile it to gates, tape it out, submit it. The market scores it onchain against the current champion.

Win and your model takes over. You earn half of every fee it makes.
```

**Honest limits** (people trust this)

```
What Krisis missed in the backtest:

14 quiet rugs where the code looked clean and liquidity was pulled later
5 honeypots that only switched on after launch

That's why every scam flag also marks the deployer onchain. The next token from that wallet starts flagged.
```

## Tags

#XLayer #TapeOut #onchainAI @XLayerOfficial @okx
