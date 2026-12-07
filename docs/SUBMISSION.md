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

**Elevator pitch**
Krisis is a scam firewall built from TapeOut circuits on X Layer. We trained a neural network to spot scam tokens, compiled it into 1,389 NAND gates, and taped it out on our own TapeOut processor with three more circuits: 4 circuits, 1,609 gates and 1 latch in all. Before anyone buys a token, Krisis reads its code, test trades it in a call that always reverts, and the circuits return clear, caution or scam. Any wallet, DEX, launchpad or AI agent can call it inside its own transaction, and anyone can replay a verdict on the processor. In a backtest of 278 X Layer launches, all 222 tokens it blocked became honeypots or rugs, and it blocked none of the 26 still alive. Reading is free, enforcing costs 0.1% per guarded swap, and whoever tapes out a better detector takes over and earns half the fees.

**电梯演讲**
Krisis 是用 X Layer 上的 TapeOut 电路搭建的防诈骗防火墙。我们训练了一个识别诈骗代币的神经网络，把它编译成 1,389 个 NAND 门，和另外三个电路一起流片到我们自己的 TapeOut 处理器上：共 4 个电路、1,609 个门和 1 个锁存器。在任何人买入代币之前，Krisis 读取合约代码，在必定回滚的调用里试买试卖，由电路给出安全、警惕或诈骗的判定。任何钱包、DEX、发射平台或 AI 代理都能在自己的交易里调用它，任何人都能在处理器上重放判定。在对 278 个 X Layer 新币的回测中，被拦截的 222 个代币全部变成貔貅盘或跑路盘，26 个存活代币无一被误拦。读取免费，强制拦截每笔受保护交易收 0.1%，谁流片出更好的检测器，就能取而代之并获得一半手续费。

**One line:** A scam-token detector that lives onchain: a trained neural network taped out as TapeOut circuits on X Layer, which any wallet, DEX, launchpad or AI agent can ask "is this token a trap?" before it buys.

**Links**
- GitHub: https://github.com/victorjayeoba/krisis
- Live app: https://usekrisis.vercel.app
- Demo video: [YouTube URL]

**Processor and circuits (X Layer mainnet)**
- Processor (`KRIS`): 0xa0DFB9fCC31637CC4e6867D549b59B9236eB36Fc
- Circuit IDs: C1 encoder 1, C2 detector 2, C3 deployer mark 3, C4 verdict 4
- KrisisGuard: 0xa66f9DbCb28695Dd786c384a16C39544311a4210 · ModelMarket: 0x460A549767444b0A43093AA9ac064fCB88d64a24 · FeatureExtractor: 0xd9AA718ca7C11B7Ad004d0e66F73558DD469F70A · TradeSim: 0x6D73FD3275c03Fc0E1d4b771e724DA016B0109cB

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
