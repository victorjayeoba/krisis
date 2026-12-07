# Krisis demo video (2:30)

Record the screen with voice. Under 3 minutes. Upload to YouTube as unlisted or public, and paste the link in the README and the form.

**Before you record:** open the site, the Check page and `docs/BACKTEST.md` in tabs. Mute notifications. Zoom the browser to 110%.

| Time | On screen | Say |
| --- | --- | --- |
| 0:00 to 0:15 | `docs/BACKTEST.md`, the "What happened to them" table | "We took 278 tokens launched on X Layer DEXes. Nine out of ten are now honeypots or rugs. If you bought one, your money is gone." |
| 0:15 to 0:30 | The landing page hero | "Today's scam warnings come from servers. A smart contract can't call them, and their answers can change without notice. Krisis puts the detector onchain." |
| 0:30 to 0:55 | Check page, click **A rug** | "This token was rugged. Krisis looked at it 20 seconds after launch, when it was still sellable, and said scam. A sell test passes it. Our model read its code: a blacklist, a trading switch, transaction limits, and an owner still in control. It called it." Point at the reasons. |
| 0:55 to 1:10 | Click **A honeypot** | "This one lets you buy but never sell. Krisis buys and sells inside a call that always reverts, so it spots the trap without moving any money." |
| 1:10 to 1:20 | Click **A live launch** | "And a healthy launch comes back clear. Out of 26 tokens still alive today, Krisis blocked none." |
| 1:20 to 1:45 | Scroll to the circuit bits, click **Replay on the processor** | "Every verdict is a TapeOut circuit on X Layer. A neural network trained on 2,490 tokens, compiled into 1,389 NAND gates. Anyone can replay any verdict on the processor and get the same answer. Nobody can change it, including us." |
| 1:45 to 2:00 | Market page | "And it gets better in public. Anyone can tape out a better detector. ModelMarket scores it onchain, and if it wins, it becomes the detector and its author earns half the fees." |
| 2:00 to 2:20 | Alerts page, then README Business table | "Every scam flag posts a TapeSend alert any wallet or bot can read. It's free to read and paid to enforce: 0.1% on guarded swaps, launchpads pay per launch, and any contract or AI agent can call `check` inside its own transaction." |
| 2:20 to 2:30 | Landing page | "Krisis. A verdict on every X Layer token." |

## Numbers to say exactly

- 278 X Layer launches checked as they were 20 seconds after launch.
- 222 blocked. All 222 became honeypots or rugs.
- 0 of the 26 live tokens blocked.
- The model alone called 11 rugs, and 10 of them were still sellable at launch.
- 2,490 training tokens, 1,389 NAND gates, 4 circuits.

## If mainnet isn't up yet

Record on the local fork (`apps/site` dev server against the fork). Don't show an address bar that says localhost, and don't say "live on mainnet". Re-record the 1:20 to 1:45 part once mainnet is up, if there's time.
