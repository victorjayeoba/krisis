# Gate 2 research: labelled scam-token data for an X Layer detector

Date: 2026-12-03. "verified" = checked onchain with `cast` or by downloading/calling in this session. "docs" = from a cited page, not checked onchain.

## 1. Labelled datasets (downloaded and inspected)

| Dataset | Chain | Size (rows checked) | Labels | Format | License | URL |
|---|---|---|---|---|---|---|
| Trapdoor tokens (Huynh et al., arXiv 2309.04700) | ETH, Uniswap v2 | 1,859 unique scam tokens (1,702 conditional_asserting, 217 fee_manipulation, 2 numerical_exception) | scam + trapdoor type, with pool address | CSV `token_address,pool_address,type` | none declared (no LICENSE file; academic use, cite paper) | https://raw.githubusercontent.com/bsdp2023/trapdoor_data/main/trapdoor_list.csv |
| Same repo, benign list | ETH | 630 tokens | non-malicious | CSV `token_address,pool_address` | none declared | https://raw.githubusercontent.com/bsdp2023/trapdoor_data/main/non_malicious_list.csv |
| Same repo, opcode features | ETH | 1.6 MB | per-token opcode features (their features, not yours) | CSV | none declared | https://raw.githubusercontent.com/bsdp2023/trapdoor_data/main/opcodes_based_dataset.csv |
| Rug-Pull-Dataset (SoK, arXiv 2403.16082) | 2,290 ETH + 70 BSC | 2,360 addresses | Type (2,082 "Transaction Limitation", 156 "Fee", 23 "Destroy Token", 13 "Token Generation", ...), source paper, loss | CSV `No.,Chain,address,Losses,Type,Root Causes,Sources,URL` (file is padded to 1,048,575 lines, only 2,360 real rows) | none declared | https://raw.githubusercontent.com/Dianxiang111/Rug-Pull-Dataset/main/rugpull_dataset.csv |
| CRPWarner (arXiv 2403.01425) | ETH | 69 contracts ground truth | rug pull, xlsx + bytecode hex | xlsx + .hex | none declared | https://github.com/CRPWarner/RugPull/tree/main/dataset/groundtruth |
| RPHunter (arXiv 2506.18398) | ETH/BSC | 645 incidents in paper | - | not public (per TM-RugPull paper) | - | - |

Notes
- The SoK Rug-Pull-Dataset is a superset: all 1,859 Trapdoor tokens are inside it (checked: intersection = 1,859). Its extra rows: 282 from "The Art of the Scam" are honeypot *contracts*, not ERC-20 tokens, drop them; 129 "Pied-Piper" backdoor tokens and ~60 Mint/LP-drain etc. are usable.
- Net usable scam ERC-20s: about 1,859 + ~200 = ~2,050, nearly all Ethereum mainnet, 2020-2022 Uniswap v2.
- Bytecode still exists at latest block (checked AAA 0x57b5...3c33 codesize 9610, CYS 0x0037...33e). Pools are mostly drained, so a buy/sell simulation on a latest-block fork needs you to seed liquidity yourself (e.g. `deal` + addLiquidity on a fresh pair) rather than trading against the old pool.
- TokenScope: no public dataset found under that name.
- Kaggle: the well-known Kaggle "Ethereum fraud detection" set labels wallet addresses, not tokens; not usable here.

## 2. Label APIs

| API | Endpoint | Key | Rate limit seen | X Layer 196 | Notes |
|---|---|---|---|---|---|
| GoPlus token_security | `GET https://api.gopluslabs.io/api/v1/token_security/{chain_id}?contract_addresses=0x..` | not required (optional `Authorization: Bearer <token>` via Access Token API) | verified: ~14 fast calls then `code 4029 "too many requests"`; no-key calls return only 1 address even if you pass several | yes, listed in `/api/v1/supported_chains` (verified) | verified fields below |
| Honeypot.is | `GET https://api.honeypot.is/v2/IsHoneypot?address=0x..&chainID=1|56|8453` | not required (docs: "authentication is not required") | 50+ calls in a row, no throttling seen | NO: chainID=196 returns `{"code":400,"error":"Invalid chain"}` (verified) | real buy/sell simulation; returns isHoneypot, buyTax, sellTax, transferTax, pair, router |
| OKX OnchainOS token-scan | `POST https://web3.okx.com/api/v6/security/token-scan` body `{"tokenList":[{"chainId":"196","contractAddress":"0x.."}]}` (from okx/onchainos-skills source, MIT) | client supports JWT login or anonymous mode; shared key throttled per docs mirrors | not tested | intended all chains | NOT verified: web3.okx.com did not answer from this network (HTTP 000) |

GoPlus USDT0 on chain 196 (verified, full response):
```
{"code":1,"message":"OK","result":{"0x779ded0c9e1022225f8e0630b35a9b54be713736":{"buy_tax":"","cannot_buy":"0","creator_address":"0x1a6362ad64ccff5902d46d875b36e8798267d154","creator_balance":"0.09","creator_percent":"0.000000","honeypot_with_same_creator":"1","is_in_dex":"0","is_open_source":"1","is_proxy":"1","sell_tax":"","token_name":"USD₮0","token_symbol":"USD₮0","transfer_tax":""}}}
```
- Coverage on 196 is thin: no `is_honeypot`, `sell_tax`, `is_mintable`, `owner_address`, `holder_count`, `dex` for USDT0, and `is_in_dex:"0"` even though it has pools. `honeypot_with_same_creator:"1"` on USDT0 is a false positive.
- For 3 fresh X Layer tokens: two returned only name + creator (`is_honeypot:null`), one returned `is_honeypot:"0", is_mintable:"0", is_blacklisted:"0", owner_address:0x0`. So GoPlus is not a reliable label source on X Layer.
- On BSC USDT it returns full fields (`is_honeypot:"0", sell_tax:"0", is_mintable:"1", holder_count:"86091729"`).
- On old ETH Trapdoor tokens GoPlus returned `is_honeypot:null` for 13/14 and `"0"` for AAA (a known 100% sell-tax trapdoor). Do not use GoPlus to relabel historical sets.
- Honeypot.is agreed with the Trapdoor labels: 24/26 random trapdoor tokens `isHoneypot:true`, 2 unknown. On 26 benign-list tokens: 24 false, 1 true, 1 unknown.

## 3. Uniswap-v2-style DEXes on X Layer (all verified onchain at block ~77.52M)

Found by pulling `Sync(uint112,uint112)` logs from the last 4,000 blocks (119 active pairs) and calling `factory()` on each pair.

| DEX | Factory | allPairsLength | LP name | Router | Router check |
|---|---|---|---|---|---|
| PotatoSwap V2 | 0x630DB8E822805c82Ca40a54daE02dd5aC31f7fcF | 27,537 | "Potato LPs" | 0x881fb2f98c13d521009464e7d1cbf16e1b394e8e | verified: `factory()` = Potato factory, `WETH()` = WOKB, getAmountsOut 1 OKB = 80.69 USDT0 |
| Uniswap V2 | 0xDf38F24fE153761634Be942F9d859f3DBA857E95 | 14,189 | "Uniswap V2" | 0x182a927119d56008d921126764bf884221b10f59 | verified onchain + listed in Uniswap v2 deployments doc; OKB/USDT0 v2 pool is nearly empty (1 OKB -> 0.02 USDT0) |
| DYORSwap | 0x2CcaDb1e437AA9cDc741574bDa154686B1F04C09 | 11,017 | "DYOR LPs" | not found (swaps go via aggregators) | factory verified; 0 new pairs in last 2M blocks |
| AbstraDEX | 0xA7afB6163c331DDb0845843889D6f9544328846F | 517 | "ABS-LP" | - | factory verified |
| LFG | 0x0F6DcC7a1B4665b93f1c639527336540B2076449 | 125 | "LFG_LP" | - | factory verified |
| unknown | 0x702758afEDBD000A982D5A9845b0B0b32916d97b | 78 | - | - | - |
| unknown | 0x717Ab5dE152bcB2F42BA10a6a087373db1A79F84 | 67 | - | - | - |
| unknown | 0xF1cBfB1b12408dEDbA6Dcd7BB57730bAef6584fB | 29 | - | - | - |
| unknown | 0xa38498983e7b31DE851e36090bc9D1D8fB96BE5E | 22 | - | 0x5040d46386e62f9f66246dbce6a9965e3bc013f9 | router `factory()` verified |
| unknown | 0x32f2C88B2096088CF0e5Ea67D62ee1bf950d5D6e | 22 | - | - | - |

Init code hashes (from factory getters, verified): Potato 0xdd99ecd6...a45a, DYOR 0xda2f1a90...eeb5.

## 4. Recent launches on X Layer

- X Layer is ~1 block/second (2M blocks = 23.1 days, verified from timestamps).
- Public RPC `rpc.xlayer.tech` and `xlayer.drpc.org` both cap eth_getLogs at 100 blocks; rpc.xlayer.tech rate-limits at ~5 req/s (`-32016 over rate limit`).
- v2 pairs created in the last 2,000,000 blocks (exact, from `allPairsLength` now vs `--block now-2M`): Potato 17, Uniswap V2 27, DYOR 0. Total 44.
- Full PairCreated/PoolCreated log scan over the last 242,800 blocks (77,280,671 to 77,523,470, ~2.8 days): 29 Uniswap v3 pools, 6 Uniswap v2 pairs, 1 Potato pair. Extrapolated to 2M blocks: ~240 v3 pools.
- 26 of the 29 v3 pools are one bot: a new token paired with WOKB every ~4,036 blocks (~67 min), all with identical bytecode (codesize 4054, codehash 0x2bc09dd1...122f). Good demo cluster, worth checking.
- Many v2 launches use vanity addresses ending in 7777 or eeee, which points to a launchpad.

### Example tokens (verified: code exists, pool token0/token1 checked)

| block | dex | token | symbol | pool |
|---|---|---|---|---|
| 77522832 | UniV3 | 0x8894cafb46eba61ea8eae378c095040847556cdc | Hyper | 0x7037c7053ff918198011082cd5a04b13a600b1bb |
| 77518797 | UniV3 | 0x679131039466bb22613b2a0ab8220c1e2dd1674b | World | 0x77009e6ff7f4e2ad709faf8422c3abe289914cd7 |
| 77514760 | UniV3 | 0x5c25d9e370b5bfe6b6ad4775f7cc96f812691152 | XChat | 0x1157c9c0504a7bc4515c7d72afb380f7fa0c756e |
| 77510724 | UniV3 | 0xf292b126460ae956896eeb3a19b283191a4af295 | Friend | 0xd07d2e8fe1f67da37b2c588cd46f67c9dedbc140 |
| 77454171 | UniV2 | 0x69388201ac7727b8258925e2429cec42845b3008 | SZYZ | 0xa976597b716EaDD98B14933c01876C74840245Bc |
| 77453766 | UniV2 | 0x9987b9a5271d777331011dc2712e9e6680b67777 | 虎 寅虎 | 0xe33Dd88AA96C4A51cce350aCa96718Fea3e94b79 |
| 77399645 | UniV2 | 0x36872a899204b37d5715a335321b0aa2ec687777 | OPENHYPE | 0x3cac8655f543150787C35Fe6A99682D32E871577 |
| 77373297 | PotatoV2 | 0x443158a3246054c468a78099119290cf995483f9 | FUT | 0xea4f8550C605E93e2BcEFc4f445587b6f05393EB |
| 77364453 | UniV2 | 0x0c9535416fd3b772646c4575e0664fd65afeeeee | IGNIX | 0x76D3B9aE02636b826509A949259A49faeb2654C8 |
| 77290440 | UniV2 | 0xc45f4a4f23c43ef51ac7c2ae3f7c77b3f559eeee | UTC | 0x4554d5962181E8d671e97E4969cb21C7f7c233eA |

## 5. BSC and Base

RPC test: latest block, state at latest-5k, state at latest-500k, and a real `anvil --fork-url` + `cast call`.

| Chain | RPC | latest | -5k state | -500k state | anvil fork |
|---|---|---|---|---|---|
| BSC | https://bsc-rpc.publicnode.com | ok | ok | 403 | verified works |
| BSC | https://bsc.drpc.org | ok | ok | 400 | failed to get chain id (rate limit) |
| BSC | https://bsc-dataseed.bnbchain.org | ok | error -32000 | error | not usable for fork (no recent history) |
| Base | https://mainnet.base.org | ok | ok | ok | verified works |
| Base | https://base-rpc.publicnode.com, https://base.drpc.org, https://1rpc.io/base | ok | ok | ok | not tested |
| ETH | https://rpc.flashbots.net | ok | ok | ok | verified works, but later eth_call got HTTP 403 (flaky) |
| ETH | https://ethereum-rpc.publicnode.com | ok | 403 | 403 | latest only; pin `--fork-block-number` to a fresh block |
| X Layer | https://rpc.xlayer.tech, https://xlayer.drpc.org | ok | ok | ok | verified works |

DEX addresses (verified onchain):

| Chain | DEX | Factory | Router | Check |
|---|---|---|---|---|
| BSC | PancakeSwap V2 | 0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73 | 0x10ED43C718714eb63d5aA57B78B54704E256024E | 3,858,887 pairs; router.factory() matches; WETH = WBNB 0xbb4C...095c |
| BSC | Uniswap V2 | 0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6 | 0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24 | 9,623 pairs; router.factory() matches |
| Base | Uniswap V2 | 0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6 | 0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24 | 3,088,273 pairs; WETH 0x4200...0006 |
| Base | Aerodrome (Solidly-style: volatile pools are x*y=k, stable pools use different math; interface differs from Uniswap V2, not checked) | 0x420DD381b31aEf6683db6B902084cB0FFECe40Da | 0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43 | 30,062 pools; router.defaultFactory() matches |

## Recommendation

1. Scams: take the 1,859 Trapdoor tokens (ETH) now. That alone clears the 200-scam bar 9 times over, with type labels that map to your features (fee_manipulation = high sell tax, conditional_asserting = honeypot/blacklist).
2. Safe: 630 from the same repo + top tokens from a token list. Re-check each with Honeypot.is (free, no key) to drop noisy labels.
3. Fork Ethereum at latest (flashbots RPC, or a free Alchemy/Infura key for stability) and run your extractor. Old pools are drained, so seed your own pool on the fork for buy/sell tests.
4. To fix the domain gap (2020-era ETH vs 2026 X Layer), add ~300-500 recent BSC/Base tokens: pull recent PairCreated from PancakeSwap V2 / Uniswap V2 Base, label with Honeypot.is (chainID 56/8453). BSC has plenty of fresh honeypots.
5. Use X Layer only as the demo and test set. It gets too few launches (~44 v2 pairs in 23 days) and no free API simulates trades on it, so your fork simulation is the label there.

## Recent pool tables

### X Layer v2 pairs created in the last 2M blocks (allPairs index range, verified)
| dex | index | pair | token0 | token1 |
|---|---|---|---|---|
| PotatoV2 | 27520 | 0x502F29c1fa371F99c803e8Bba4859B37510fD492 | 0xe349ce7b6654ECFA2792177BB420F8C7C0A37777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27521 | 0x789FBf5Bfc737e48DC7dF05374906FDF9e42Ae15 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b | 0xEF6Af8fedE10b7C6D727A65BF575E73B424A7777 |
| PotatoV2 | 27522 | 0xf48C908A0AcE001E643791fD7217c5590b52E526 | 0x22E7dAc8091541Cd5B17e93108f95aEd7cBcf8f3 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27523 | 0x6F95Af39859DE79690b330755759BE83Cf758766 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b | 0xe779870dc6cE7E2f71667dcd99fef580972d7777 |
| PotatoV2 | 27524 | 0x114E8f6cA31f5D5f588Ee4567128051d230af6aa | 0x6a5f9259d3eC55a7B02fE7884F426a50D3bD7777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27525 | 0x03728401c22e449ec1131f77faE331fAe9a54bEe | 0x86064ae8d6A372fBCB14FCC9d65e9c49E5787759 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27526 | 0xcFEfF4DA7Ea2C11405d139F958aBd1EdF286bD9E | 0x858172E9239F594C5Eec2eB57fE335e0CD97E23F | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27527 | 0xCdD87096d1B4ccB93530899030b9b94243F8EAE4 | 0x768E194256BFd5969BC2B405341859f7346545E6 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27528 | 0xF9c53f02881F4c6EA5C1F1a9F7418C315d4940E1 | 0x7ef557DE53132b1077aF5f199E832cAF8d14C084 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27529 | 0x6760602bDf078a2E26F7AA994539899EcB32eCaa | 0x567125062B51fa637d9DB5f7EE4d3AaC3B92e3c9 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27530 | 0x4dD9EA8eef4F026635D23fff4F1f29d341a2fEfE | 0xbf7B77f7af446d168Cc62FB63F92b74B356C0dF9 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27531 | 0x8c0fD59aC58b09af38393d6f0aB277A31375101B | 0xe538905cf8410324e03A5A23C1c177a474D59b2b | 0xeB8F0Dd16EAdAc3D6351f70Ca3b94967114a140E |
| PotatoV2 | 27532 | 0xD432344A6cDe531f1E43dde9b41B98159Eb77195 | 0x08fF97b82D2267423a2D8AaB7aaB607480b038d6 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27533 | 0xc02044Efc66c25002e1d47F8C643f60aaD7890ED | 0xE204E5e33029023AbB90d16d67D774D89802ec64 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27534 | 0xc4297c0C9f1E568a8C0f9Be52E438936f93347fa | 0x1d855cFCf9Ab14934481d2C7Fc288dDb045D1361 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27535 | 0x4C70243164Dd7F6C28616d8D61EDA1081B2b533F | 0x1CF15Ea583E88564E1AEB107c247074cDEe73d67 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| PotatoV2 | 27536 | 0xea4f8550C605E93e2BcEFc4f445587b6f05393EB | 0x443158A3246054c468a78099119290Cf995483f9 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14162 | 0xFa034a7C19b7fC597aC639137CCAbE5401FF126C | 0x022e272D68c942882980d2807EfC20dE2A9d7777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14163 | 0xE1d728e034D0f06e087d3C8CbFF6C812324e3340 | 0xDA490D4328B3b70DDe6694514B16395bD30C7777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14164 | 0x968c4626eC69c5547eC05b860d35C48A4DBA50dF | 0xb5d36Dc5ced8b06314a4E2517d191933cBB2EEEe | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14165 | 0x08D160154360b0F3f54c0e4c07833cF15f4AF65c | 0x779Ded0c9e1022225f8E0630b35a9b54bE713736 | 0xA1350b868e637621646c8Db129749cE54C127777 |
| UniswapV2 | 14166 | 0x52Ae09d42632292bafdfB18D34431871b94288e5 | 0x779Ded0c9e1022225f8E0630b35a9b54bE713736 | 0xd49F10ae0E0c916dADc3B3e54Fa3Ba1c52A6EeEe |
| UniswapV2 | 14167 | 0x11a7Dba9375E8773041b04420b8BEf86C8CDe406 | 0x4C423C14FBC443A9e9B7179921b37853Fd207777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14168 | 0x3149615f2b85B29f2E8E848a8AC0a9A87f20cF5e | 0x755d959C908cc1eD202703cc45C483F3D38F7777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14169 | 0x151528761c64e863D300B92BE86F594d835074f0 | 0x27D62249488fc66ECBb92C8da3F56f700B8e8501 | 0x29B4Ee16b194C16a29428bf07dD7409803A37777 |
| UniswapV2 | 14170 | 0xb02FD8297c5BF7cf0Fa73f844fe3A44F9F90c994 | 0x03814915b5284988d703E0ab9d295652A713C2a9 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14171 | 0x54E62ecFaE695d13f77CD3Fb06cbcA5B6CB8a8E0 | 0xd803F4D088F2d6AAA973ECC74F28928A33E2482e | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14172 | 0x0A4758E480Fe7fCA68B7EA5A3B91355699098742 | 0x779Ded0c9e1022225f8E0630b35a9b54bE713736 | 0xD773b56360f24E33E7EE83A88C65dAB3EE130D6e |
| UniswapV2 | 14173 | 0xe5E06E7387e60A449BE1Be9A7F32FF7E3d8fec5F | 0x88477da0D938B35D5a656980847FCcbB94cB7777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14174 | 0xd0602801F072686Ec3C1e57C5FdFc11BeeEd1289 | 0x1826B328FE41437688dCC5C43Cd194E735F2f54F | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14175 | 0xfB4B7D90FE94652Ba71dcf708B312Ce07c89124f | 0x1bbF0eD984Dc0f1E3C64A09014804E955b150aDF | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14176 | 0xB228D3E1997dc23149700cDc2F272828E7Fb7F8e | 0x72CF0FE1d6594479eE4Be477869EEdAb30Cd7777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14177 | 0x29165E0AAab87656D18bdfAaFd9ebf5e20878Ff8 | 0xb7b7A272a9fd56dA348f63004c633a692f257777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14178 | 0x4fCf1A5f4E3b92F313dd44b47FDAadB2E62cCfb7 | 0xc4502Bf4E740178e481b33a38d0D17613fdBcFf3 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14179 | 0x0ce70103c17EbdA04dbCBd0Ea707d8DAdFAF601d | 0x8e6ec426855C3BcA2be7e865065ddfc280897777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14180 | 0x6E42cBa00d42B9E3B62F65f2B8e8686Ad9C987d4 | 0x9AE67651308f631a9BD9edB73BC8a850C74AFD14 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14181 | 0x97e054A513ac5C04fD4C844f98BAEEf9fF38Bd20 | 0x3A715412f0eE455c614ff54A418fFf55a8C67777 | 0x8e2eeD8b8B5E13Ea7BF38e50d7821d2C57309072 |
| UniswapV2 | 14182 | 0x287E29c1Abe92e8FddE9e26355807048DBeA7C44 | 0xc18349E3C88C1b53121259aFB419940fB7007777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14183 | 0x4554d5962181E8d671e97E4969cb21C7f7c233eA | 0xc45f4A4f23c43EF51Ac7C2aE3F7C77b3F559EeeE | 0xCcCcDA3bfAc05413D28103D0Ad3ffd0791B7Cccc |
| UniswapV2 | 14184 | 0x76D3B9aE02636b826509A949259A49faeb2654C8 | 0x0C9535416FD3b772646c4575e0664Fd65afEeEEE | 0x6666573D7E15beB190191C6C2a4c2D8a17bBeeee |
| UniswapV2 | 14185 | 0x3cac8655f543150787C35Fe6A99682D32E871577 | 0x36872a899204B37d5715a335321B0aa2Ec687777 | 0xe538905cf8410324e03A5A23C1c177a474D59b2b |
| UniswapV2 | 14186 | 0x37f0eC1689d8DC38FBd45Ba7159AE780519aAAC1 | 0x41333Df9E7639188BBfca5522dC4844398Af9f9E | 0x950758B0b7D4D324ECcC88558F8D025088867777 |
| UniswapV2 | 14187 | 0xe33Dd88AA96C4A51cce350aCa96718Fea3e94b79 | 0x9987B9A5271d777331011dC2712e9e6680b67777 | 0xE7E553Cd128F0011777323A0b44a7b96EA1CB540 |
| UniswapV2 | 14188 | 0xa976597b716EaDD98B14933c01876C74840245Bc | 0x69388201Ac7727b8258925e2429CEC42845b3008 | 0x779Ded0c9e1022225f8E0630b35a9b54bE713736 |

### PairCreated/PoolCreated logs, blocks 77,280,671 to 77,523,470

| block | factory | event | token0/tokenA | token1/tokenB | pool (v3 only) |
|---|---|---|---|---|---|
| 77290440 | 0xdf38f24fe153761634be942f9d859f3dba857e95 | PairCreated(v2) | 0xc45f4a4f23c43ef51ac7c2ae3f7c77b3f559eeee | 0xccccda3bfac05413d28103d0ad3ffd0791b7cccc | - |
| 77364453 | 0xdf38f24fe153761634be942f9d859f3dba857e95 | PairCreated(v2) | 0x0c9535416fd3b772646c4575e0664fd65afeeeee | 0x6666573d7e15beb190191c6c2a4c2d8a17bbeeee | - |
| 77373297 | 0x630db8e822805c82ca40a54dae02dd5ac31f7fcf | PairCreated(v2) | 0x443158a3246054c468a78099119290cf995483f9 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | - |
| 77399645 | 0xdf38f24fe153761634be942f9d859f3dba857e95 | PairCreated(v2) | 0x36872a899204b37d5715a335321b0aa2ec687777 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | - |
| 77406750 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xa21f6f54723e493175f4e602c4375d4c22e9e572 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0xb610ca7ce5dccccc24b7acf2b1f3c3be9ddd8746 |
| 77410790 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xdfd48ac0d963ce024c08f8114ba104a06a606efe | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x9d9e0943e66e919244149fde4d8ea00684d19ff8 |
| 77414827 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x3cff5c2fb69181df67efae9dae5b9c6595939c8e | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x9c2a74df69fca47237cf5547ad1d7ee94c7a8e65 |
| 77417036 | 0xdf38f24fe153761634be942f9d859f3dba857e95 | PairCreated(v2) | 0x41333df9e7639188bbfca5522dc4844398af9f9e | 0x950758b0b7d4d324eccc88558f8d025088867777 | - |
| 77418864 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xd6df8096e763d19d8869348581bc38d3b051bab1 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0xd36cecf7f5938c678857df1a173eb72b7e2ea710 |
| 77422900 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x6409d6c9efcc3dd85e817845f0d06157a5b03632 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x7c129723eb62ac38c0b9f96ed20d653a547d62f2 |
| 77426936 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x8b81a42e95382891afc7d67650649c3ebc5d6c9e | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x90066a322dd3cd40387271631342f8f68266cf7e |
| 77430971 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x28a4132a6461acb05f29e3239a0fd3585e2bf5b2 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x2ce8433f41025dee45f7c7c6fc06d21063664837 |
| 77435008 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x7626372c2670ce0d5d9c6ae17fc04913cce2bd7a | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x3cc8d5a42fe31d5b7eb40e4b6edbca1d32713f6a |
| 77439043 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0xf3436d26b80490e0c53e678f32c16cd5e95bdce7 | 0x2ec69e90d71638d425dcd500382c03ff0dcd791a |
| 77443079 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x14a7dd0cdf178912d0f9bf3bbbecfe1d9ba177a4 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x0102f30dfbc3e9e6a78fae33d6fe041baea5da51 |
| 77447116 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x1b1af6583ab3c24bbdda3b8d3f069f4f5b1acfcd | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x86a5ff92938f4ad6f47f92e64299fb3a7d374c99 |
| 77451154 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x80fa078d8837376854fb99f84b9aa993272036bb | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0xc3f5dc43e0b5d296656c8271d33bca3d021a8cb3 |
| 77453766 | 0xdf38f24fe153761634be942f9d859f3dba857e95 | PairCreated(v2) | 0x9987b9a5271d777331011dc2712e9e6680b67777 | 0xe7e553cd128f0011777323a0b44a7b96ea1cb540 | - |
| 77454171 | 0xdf38f24fe153761634be942f9d859f3dba857e95 | PairCreated(v2) | 0x69388201ac7727b8258925e2429cec42845b3008 | 0x779ded0c9e1022225f8e0630b35a9b54be713736 | - |
| 77455190 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x089f82d14cb320b1abe5eda399095e8f44568f4d | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x45f4728e70137d7a825df4f2cfbbcf89fb31111b |
| 77459227 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xb72760082dc235ac25ea915aae59607ce83fe488 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x8cadb5ca10d1c98e5d3c1055b9cfb64fc552df91 |
| 77466330 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0xfbc5a72cd50798b0c6d307eaa598b2b954340c0b | 0x3c9338d02ef1bde419371ee7e3624bd6518e8845 |
| 77470366 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x7a9b3bef05fb9bf5e588264d732a74d00c8acf99 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x6ea5b636450529ffcd07c4b7bfa4dc4f6e92d105 |
| 77474402 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xd9752b17d10f2d5533dbfb06935553a1104027cb | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0xef0469f6aee32ff10158d550d5aa25656c3909ed |
| 77478439 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xb01ce65fe7327b0b5fa742ec849caf30bd00cdab | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x249ffc87b7d5a77646a914beb38b3c8762b85291 |
| 77482474 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0xf4b45e1091b396db1163cd0cc54f0f6a82659c03 | 0xda55e22a111a2f08fab53b8654dec191688ccd9d |
| 77486510 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xba42cf5b81b35ebc89fbe628d49ad8fb704b7bda | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x952c8037f1f610e97584850905b429d7089c2132 |
| 77490546 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x408991205852ce1620ff0fe6e4f7dda14c186b15 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0xe5db7c04d3b7edfc4abd5e14d6988ed753cefcb1 |
| 77494583 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x2b2d7413bb7b5bb2ac1de3b41cdd3b5f93137b19 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x445cc63aa4fea344736e29dc269b984d2966aa6d |
| 77498618 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xc43f33662a2c53c3db56951dd021fe1c9fba8824 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x7bb856703521e70a0c5e72cb2908207b7eea3739 |
| 77502653 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xbf9ad3c7d88395659f9ee0fc9df3e2feca2920bd | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x21a5d862f1ca99058b1481226853f5089d6ee410 |
| 77506689 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xe3442eb3915c7465d4988a6953f8ee061ab4a598 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0xeba6864039d9ed2fbebf7c7dd34a71a0bde50aa6 |
| 77510724 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0xf292b126460ae956896eeb3a19b283191a4af295 | 0xd07d2e8fe1f67da37b2c588cd46f67c9dedbc140 |
| 77514760 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x5c25d9e370b5bfe6b6ad4775f7cc96f812691152 | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x1157c9c0504a7bc4515c7d72afb380f7fa0c756e |
| 77518797 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x679131039466bb22613b2a0ab8220c1e2dd1674b | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x77009e6ff7f4e2ad709faf8422c3abe289914cd7 |
| 77522832 | 0x4b2ab38dbf28d31d467aa8993f6c2585981d6804 | PoolCreated(v3) | 0x8894cafb46eba61ea8eae378c095040847556cdc | 0xe538905cf8410324e03a5a23c1c177a474d59b2b | 0x7037c7053ff918198011082cd5a04b13a600b1bb |

Downloaded raw files: /private/tmp/claude-501/-Users-Apple--claude-spares-spare-XKC8T1/c685436d-956d-408c-b495-2b3a1985b0bf/scratchpad/dl/
