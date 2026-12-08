# Connecting Krisis end to end

Status: done. Krisis is live on X Layer mainnet and the app reads from it. Addresses: [`contracts/deployments/196.json`](../contracts/deployments/196.json). Proof and a judge's path: [JUDGES.md](JUDGES.md).

## Where it stands

| Piece | State |
| --- | --- |
| Contracts (Guard, ModelMarket, TradeSim, FeatureExtractor, 4 circuits) | **On mainnet.** Processor `KRIS` at `0xa0DFB9fCC31637CC4e6867D549b59B9236eB36Fc`, circuits 1 to 4. Seed model scored 815 / 914 onchain and crowned. |
| `apps/site` Check, Feed, Alerts, Market | Live at [usekrisis.vercel.app](https://usekrisis.vercel.app/check), reading mainnet. Feed and Alerts show real scam flags. |
| `apps/site` config | Synced with `DEPLOYMENT=196 npm run sync`. |
| TapeSend | Every flag posts a public alert to the Krisis inbox. |
| DeWEB | The app is also published at `tape://1.2.501.tape` ([1-2-501.tapekit.org](https://1-2-501.tapekit.org/)). |

The steps below are the plan we followed, kept as a record.

## Steps, in order

1. **Fund the deploy wallet** (you): about 0.1 OKB + 0.12 BEM. BEM comes from the BEM/WOKB pool in OKX Wallet's X Layer swap.
2. **Dry run** (you, it needs your keystore password):
   `cd contracts && forge script script/Deploy.s.sol --rpc-url xlayer --account tripwire-deployer`
   It prints the OKB and BEM it would spend. Nothing is sent.
3. **Mainnet deploy** (you, after you confirm the amount): the same command plus `--broadcast`. It writes `contracts/deployments/196.json`.
4. **Point the app at mainnet** (me): `DEPLOYMENT=196 npm run sync` in `apps/site`. The app reads from `rpc.xlayer.tech` automatically.
5. **Check real tokens** (me): run the Check page on a known good token (WOKB, USDT) and a known scam from the test set, and compare with the fork results.
6. **Fill the pages** (done: Check, Feed, Alerts, Market; Chip and Swap cut):
   - Feed: `Decision` events from the guard (read only).
   - Alerts: TapeSend `Sent` events to our inbox (read only).
   - Market: champion + leaderboard from ModelMarket (read only).
   - Chip: replay a past decision gate by gate (`processor.eval`).
   - Swap: needs a wallet and real funds. Cut it from the nav today unless there's time left.
7. **Link the buttons** (done): one site, the marketing pages and the app share the same header.
8. **Host** (you pick): Vercel for both apps is fastest. Publishing to DeWEB inside the C4 container is the TapeOut-native option and scores better, but it costs more time.

Writes (flag, submit model, swap) need a connected wallet. The judges' path can run fully read only, so they're not on the critical path.
