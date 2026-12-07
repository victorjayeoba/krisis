# Krisis demo video: production plan

Goal: a 2:30 to 2:45 demo that scores 9/10 on the judges' video criterion: problem, core features, users and business model, and how it uses TapeOut. Script source: [VIDEO.md](VIDEO.md).

## Spec

| | |
| --- | --- |
| Output | `video/out/krisis-demo.mp4`, 1920×1080, 30 fps, H.264 + AAC |
| Length | 2:30 to 2:45, under the 3:00 limit |
| Voice | Fish (the channel voice), one clip per scene, loudness normalised to −16 LUFS |
| Captions | Burned in, one line at a time, so it works muted. Rendered in the page, in the site's font. |
| Look | The site's own palette: night `#0d0e0d`, clear green `#99ff4b`, caution amber `#f2b84b`, scam red `#ff6b5e`. Krisis logo on the intro and outro. No address bar, no localhost, no contract addresses. |
| Data | The app on the X Layer mainnet fork: real tokens, real verdicts. Nothing claims "live on mainnet". |

## Scenes

| # | Scene | Picture | Voice (short) |
| --- | --- | --- | --- |
| 1 | **Intro** | Logo card: Krisis, "A verdict on every X Layer token." | "This is Krisis." |
| 2 | **The problem** | Stat card: 278 launches, 9 in 10 went bad | Nine in ten X Layer launches we checked are now honeypots or rugs. |
| 3 | **Why now** | Landing hero | Warnings today come from servers that contracts can't call. |
| 4 | **The rug** | Check page, click "A rug", verdict Scam, reasons | Sellable at launch, the model called it from its code. |
| 5 | **The honeypot** | Click "A honeypot" | Buy works, sell fails, caught without moving money. |
| 6 | **A good token** | Click "A live launch", verdict Clear | Healthy launches pass. 0 of 26 live tokens blocked. |
| 7 | **The chip** | Scroll to the circuit bits, click Replay on the processor | Trained net, 1,389 NAND gates, anyone can replay it. |
| 8 | **Proof** | Backtest card: 222 of 222, 0 of 26, 10 | The backtest numbers. |
| 9 | **Model market** | Market page | Anyone can beat the model and earn half the fees. |
| 10 | **Alerts + business** | Alerts page, then business card | TapeSend alerts. Free to read, paid to enforce. |
| 11 | **Outro** | Logo card: Krisis, tagline, GitHub, "Built on TapeOut · X Layer" | "Krisis. A verdict on every X Layer token." |

## Pipeline (`video/`)

1. `scenes.mjs`: every scene's voice line and browser actions in one list.
2. `voice.mjs`: Fish TTS for each line → `out/vo/NN.wav`, then measure each length.
3. `record.mjs`: Playwright records each scene in its own 1920×1080 browser context. Each scene runs for its voice length plus 0.6 s, with the caption drawn on the page. Cards (intro, stats, business, outro) are small HTML pages in `video/cards/`.
4. `build.sh`: ffmpeg trims each clip to its voice, puts the voice under it, joins the scenes with short fades, normalises loudness, and writes the MP4.

## Checks before it ships

- Watch it once through: every verdict on screen matches what the voice says.
- No localhost, address bar, wallet popups or error toasts in frame.
- Under 3:00.
- Numbers match `docs/BACKTEST.md` exactly.
