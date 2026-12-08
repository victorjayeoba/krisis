# Judging Krisis in 5 minutes

Krisis is a scam-token detector that runs onchain: a trained neural network compiled to 1,389 NAND gates and taped out on our own TapeOut processor on X Layer mainnet. Every claim below has a link you can check, and none of it needs a wallet.

## The 5-minute path

| Time | Do this | You should see | It proves |
| --- | --- | --- | --- |
| 0:00 | Watch the first minute of the [demo video](https://www.youtube.com/watch?v=mzTUu1iPx_0) (2:16 in all) | A real X Layer rug called at launch, the chip deciding live | The product, end to end |
| 1:00 | Open [usekrisis.vercel.app/check](https://usekrisis.vercel.app/check) and click **A honeypot** under the box | **Scam.** in red within a few seconds: "We bought it in a test trade but could not sell it back." | A live verdict from mainnet, no wallet |
| 1:30 | Click **A rug** | **Scam.** The test trade passed, so the model called it from the token's code alone | The model sees what a sell test misses |
| 2:00 | Click **USD₮0** | **Clear.** | It doesn't block real tokens |
| 2:15 | Scroll down on any result to **How the chip decided** | The bits C1, C2, C3 and C4 read and wrote, then **Replay on the processor** | The verdict is a circuit, not our server |
| 2:45 | Open [Alerts](https://usekrisis.vercel.app/alerts) | Public TapeSend messages "Krisis: scam token 0x…", one per flagged token | Live TapeSend on mainnet |
| 3:15 | Open [Market](https://usekrisis.vercel.app/market) | Champion circuit #2 at **815 / 914** on 457 public test samples | The model was scored onchain, and anyone can replace it |
| 3:45 | Read the [backtest](BACKTEST.md) headline | 278 real X Layer launches. Blocked 222, **all 222 went bad**. Blocked **0 of 26** still alive. | It works on X Layer tokens, not just training data |
| 4:30 | Optional: open the [DeWEB edition](https://1-2-501.tapekit.org/) | The same app, served from X Layer at `tape://1.2.501.tape` (first load takes about 40 s while it reads from chain) | DeWEB and TapeKit integration |

## Scoring guide

| Criterion | What to look at | Evidence |
| --- | --- | --- |
| **User value and commercial potential** | 9 in 10 tokens launched against WOKB on PotatoSwap and UniV2 went bad (216 honeypots, 36 rugs, 26 alive). Free to read, 0.1% to enforce through `safeSwap`, half of fees to the best model's author. | [Backtest](BACKTEST.md), [Business](../README.md#business) |
| **Innovation** | The only trained ML classifier we know of running as TapeOut gates, compiled by our own `bnn2tape`. A market where a better circuit replaces it onchain. | [How it works](../README.md#how-it-works), `packages/bnn2tape/` |
| **Ecosystem integration** | Own processor `KRIS`. 4 circuits using `eval` and `step`. TapeSend alerts on every flag. App on DeWEB with a TapeKit name. ModelMarket scores circuits with `eval`. | Onchain proof below |
| **Product readiness and UX** | Paste any address, get Clear, Caution or Scam with plain reasons. Every page reads mainnet with no wallet: Check in about 1 s, Alerts about 2 s, Market about 2 s, Feed about 4 s. 25 Foundry tests. | [Live app](https://usekrisis.vercel.app/check), `contracts/test/` |
| **Demo video** | 2:16, under the 3-minute limit | [YouTube](https://www.youtube.com/watch?v=mzTUu1iPx_0) |

## Onchain proof (X Layer mainnet, chain 196)

| What | Transaction or address |
| --- | --- |
| Processor "Krisis" (`KRIS`) created from the official factory | [`0xe2891e…8d0e`](https://web3.okx.com/explorer/x-layer/evm/tx/0xe2891e388c30d5e15eb239e044dca07162ed0977093839a2a964673143598d0e) → [`0xa0DFB9…36Fc`](https://web3.okx.com/explorer/x-layer/evm/address/0xa0DFB9fCC31637CC4e6867D549b59B9236eB36Fc) |
| C1 encoder taped out (circuit 1) | [`0x92893d…3975`](https://web3.okx.com/explorer/x-layer/evm/tx/0x92893d49ce8ae6c29b2165a9ea9d781f3b2d33bcee894b245fd3df92875c3975) |
| C2 detector, the trained net (circuit 2) | [`0x3bff8c…ff0c`](https://web3.okx.com/explorer/x-layer/evm/tx/0x3bff8c5e5f268f6eff739d6cc326a4c3d053c225689262b4ecf800b4cbcbff0c) |
| C3 deployer latch (circuit 3) | [`0xd52b8f…1913`](https://web3.okx.com/explorer/x-layer/evm/tx/0xd52b8f9660b0b88743ed03c99d9e1d80030b02fd94db17dcae02213489b11913) |
| C4 verdict (circuit 4) | [`0x5d0a41…f161`](https://web3.okx.com/explorer/x-layer/evm/tx/0x5d0a418a75a0b732005efa34be2abcfe81957886079c5b160fcec6c56477f161) |
| KrisisGuard deployed | [`0xa66f9D…4210`](https://web3.okx.com/explorer/x-layer/evm/address/0xa66f9DbCb28695Dd786c384a16C39544311a4210) |
| TapeSend alert container opened | [`0x2e3be7…ed92`](https://web3.okx.com/explorer/x-layer/evm/tx/0x2e3be78798b31c3ec48abb7e54d736926edcee17f9319d35099d08a1b689ed92) |
| Seed model scored 815 / 914 and crowned detector, in one tx | [`0x0186f0…9fee`](https://web3.okx.com/explorer/x-layer/evm/tx/0x0186f065d69062dba9088f7cdd0c979ffcc426f457a5247a07ca1279115f9fee) |
| Flag 1: honeypot `0x5697…69bd`, deployer marked, TapeSend message 0 | [`0xd026c4…208c`](https://web3.okx.com/explorer/x-layer/evm/tx/0xd026c406aabdcda2b9ad7ebfcf8c145064d8cb51e3a0cfe7eed3e345c6d1208c) |
| Flag 2: honeypot `0x683c…87b2`, its deployer already marked by C3 | [`0x9e2b53…b357`](https://web3.okx.com/explorer/x-layer/evm/tx/0x9e2b533a7e829867fb53f9313aa592a6a090e49aa03ec9a1a36366303df6b357) |
| Flag 3: rug `0xbc0b…1111`, called by the model from code alone | [`0x811335…82f1`](https://web3.okx.com/explorer/x-layer/evm/tx/0x8113356a44f6c6be5feec12807892ac39d68f3adf0afdf7580c6f922034982f1) |
| Case file: the `0xbc0b` deployer pulls 64.018806878683641880 WOKB, 20 min after launch ([full story](../README.md#case-file-one-rug-to-the-wei)) | [`0x02ff5d…f94a`](https://web3.okx.com/explorer/x-layer/evm/tx/0x02ff5dd58f25351e243aa8a93b1135c7f5ba77a07024c3fdbe030365836df94a) |
| Flag 4: honeypot `0x13e6…7999` | [`0xb5ae37…336e`](https://web3.okx.com/explorer/x-layer/evm/tx/0xb5ae377ed906bfe478bcc803da6a91d296f544eae941aad94e59a468283c336e) |
| DeWEB site `tape://1.2.501.tape`, activated and paid | [Status page](https://1-2-501.tapekit.org/.tape/status) |

All addresses: [`contracts/deployments/196.json`](../contracts/deployments/196.json).

## Check it yourself without trusting us

Needs [Foundry](https://getfoundry.sh) (`cast`). Every call is a free read against the public RPC.

**1. Ask the guard about a token.** The last booleans are `risky` then `scam`.

```bash
cast call 0xa66f9DbCb28695Dd786c384a16C39544311a4210 \
  'check(address)((uint32,uint32,(bool,bool,uint16,uint16),bool,bool,bool,bool,bool,bool,address,address,address))' \
  0x13e69129a41f59a17103aa29ce2fbce72ecd7999 --rpc-url https://rpc.xlayer.tech
```

| Token | Trade (bought, sold) | Result |
| --- | --- | --- |
| `0x13e6…7999` honeypot | bought, **not sold** | `scam = true` |
| `0xbc0b…1111` rug | bought and sold | `modelScam = true`, `scam = true` |
| `0x779D…3736` USD₮0 | bought and sold | `scam = false` |

**2. Run the trained model on the processor yourself.** Sample 50 of ModelMarket's public test set is a scam. Its 21 input bits are `0x80c31e`.

```bash
cast call 0xa0DFB9fCC31637CC4e6867D549b59B9236eB36Fc 'eval(uint256,bytes)(bytes)' 2 0x80c31e --rpc-url https://rpc.xlayer.tech
# 0x03: caution and scam, matching the label
```

Sample 400 is safe: the same call with `0x010102` returns `0x00`.

**3. Check the champion.**

```bash
cast call 0x460A549767444b0A43093AA9ac064fCB88d64a24 'championScore()(uint256)' --rpc-url https://rpc.xlayer.tech
# 815
```

**4. Check the circuits.** C2, the trained detector, has 21 inputs, 2 outputs and 1,389 gates. The guard owns C4; our deployer owns C1 to C3.

```bash
cast call 0xa0DFB9fCC31637CC4e6867D549b59B9236eB36Fc 'circuitInfo(uint256)(uint256,uint256,uint256,uint256)' 2 --rpc-url https://rpc.xlayer.tech
# 21, 2, 0, 1389
cast call 0xa0DFB9fCC31637CC4e6867D549b59B9236eB36Fc 'ownerOf(uint256)(address)' 4 --rpc-url https://rpc.xlayer.tech
# 0xa66f9DbCb28695Dd786c384a16C39544311a4210 (KrisisGuard)
```

**5. Count the TapeSend scam alerts.**

```bash
cast call 0xe61A9C7213a6Aa616C246a2B569e555B417b25ee 'inboxCount(bytes32)(uint256)' \
  0x0000000000000000000000c4c046ad646b58f91953da968a5783d73b97515cbd --rpc-url https://rpc.xlayer.tech
# 5
```

**6. Check the deployer mark.** The rug's deployer was flagged by C3, so their next token starts flagged.

```bash
cast call 0xa66f9DbCb28695Dd786c384a16C39544311a4210 'isMarked(address)(bool)' \
  0x3E6a14DBFfA4Fe08Ac715124b688cA366e43AC1D --rpc-url https://rpc.xlayer.tech
# true
```

## Honest limits

- **Caution is noisy.** It warns on 11 of 26 live X Layer tokens. That's why caution never blocks.
- **The model was trained on Ethereum and BSC tokens.** The X Layer backtest is its first test here, and the next model will be retrained on X Layer labels through ModelMarket.
- **Quiet rugs slip through.** 14 rugs in the backtest had ordinary code and passed the trade test.
- **The test set is public**, so a candidate model could overfit it. A hidden holdout is the next step.
- **Not audited.** Built in 4 days, first commit Dec 3, 2026.
