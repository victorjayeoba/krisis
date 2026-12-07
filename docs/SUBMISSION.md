# Submission: deploy runbook and form text

Form: https://forms.gle/EoDNbxQ65dev1wFd9 · Deadline **23:59 UTC Dec 7**. Submit by 23:30.

## 1. Deploy (you run these, you type your keystore password)

Check the wallet first (I can do this for you):

```bash
cast balance 0xCdE22c180bEdf4113480C5Ab85f61C14EB98d790 --ether --rpc-url https://xlayerrpc.okx.com
```

Dry run. It prints what it would spend and sends nothing:

```bash
cd ~/dev/hack/xlayer-tapeout/contracts && forge script script/Deploy.s.sol --rpc-url xlayer --account tripwire-deployer
```

Real deploy. Only after the dry run looks right:

```bash
cd ~/dev/hack/xlayer-tapeout/contracts && MAX_OKB=200000000000000000 forge script script/Deploy.s.sol --rpc-url xlayer --account tripwire-deployer --broadcast --slow
```

It writes `contracts/deployments/196.json`. After that, I point the app at mainnet, fill in the README addresses and push.

## 2. Form answers

Fields in brackets get filled in after the deploy and the video.

**Project name:** Krisis

**One line:** A scam-token detector that lives onchain: a trained neural network taped out as TapeOut circuits on X Layer, which any wallet, DEX, launchpad or AI agent can ask "is this token a trap?" before it buys.

**Links**
- GitHub: https://github.com/victorjayeoba/tripwire
- Live app: [Vercel URL]
- Demo video: [YouTube URL]

**Processor and circuits (X Layer mainnet)**
- Processor (`KRIS`): [address from 196.json]
- Circuit IDs: C1 encoder [id], C2 detector [id], C3 deployer mark [id], C4 verdict [id]
- KrisisGuard: [address] · ModelMarket: [address] · FeatureExtractor: [address] · TradeSim: [address]

**What it does**
Krisis reads a token's own bytecode and runs a tiny buy and sell inside a call that always reverts. Four TapeOut circuits turn that into a verdict: an encoder (C1), a trained ternary neural network with 1,389 NAND gates (C2), a per-deployer latch run with `step` (C3), and a verdict circuit (C4) that combines the model with hard trade rules. Scam blocks, caution warns, clear passes. Every verdict can be replayed on the processor.

**Proof it works on X Layer**
We backtested the real detector on 278 tokens launched on PotatoSwap and UniV2, as they were 20 seconds after launch. Krisis blocked 222, and all 222 later became honeypots or rugs. It blocked none of the 26 tokens still alive. The model alone called 11 rugs, 10 of which were still sellable at launch, so a sell test would have passed them. Method and every token: docs/BACKTEST.md.

**Target users and how we reach them**
Traders buying new tokens, through the wallets, DEX routers, launchpads and AI trading agents they already use. We reach them through integrations: one `check(token)` call inside a contract, starting with X Layer DEXes and launchpads, then wallets and agent frameworks, then other EVM chains.

**Revenue model and why users keep paying**
Free to read, paid to enforce. Reading a verdict is free, which is how Krisis spreads. `safeSwap`, a buy that reverts on a scam, takes 0.1%, with a revenue share for wallets that route through it. AI agents pay the same 0.1% per guarded trade. Launchpads pay 1 to 5 USDT per launch for screening and a "Krisis-checked" badge. Half of all fees go to the author of the best detector, so the model keeps improving in public. Users keep paying because 9 in 10 new tokens on these DEXes go bad, and the check costs less than a single bad buy.

**TapeOut ecosystem used**
Own processor launched from the official factory (`KRIS`), 4 circuits using both `eval` and `step`, TapeSend alerts for every flagged scam, and ModelMarket, which scores submitted detector circuits onchain with `eval` over a public test set. Open-source compiler `bnn2tape` turns small ternary neural nets into TapeOut netlists.

**Built during the event**
Everything. First commit Dec 3, 2026: the compiler, model, circuits, contracts, app and backtest.

**Team:** Victor Jayeoba (solo) [confirm]
