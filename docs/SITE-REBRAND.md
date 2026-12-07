# apps/site rebrand plan: Sphere to Krisis

Rule: same layout, same Rive files, same images, same motion. Only words change, plus the header logo.

## How it's applied

- One `rewrite` table in `scripts/port.mjs`: `[old text, new text]` pairs run over `ported.html`, so `npm run port` stays reproducible.
- The header sphere SVG gets swapped for the Krisis hairline mark (from `docs/brand/krisis-logo.svg`, inline, `currentColor` so the dark hero switch still works) plus a "krisis" wordmark in the same font as the old one.
- `<title>`, meta description and favicon text change too.

## Copy, top to bottom

| Section | Sphere text | Krisis text |
| --- | --- | --- |
| Nav | Products, Solutions, Pricing, Resources, Company | Product, How it works, Model market, Docs, GitHub |
| Nav buttons | Log in / Get a demo | Open app / Check a token |
| Hero h1 | AI-native tax compliance for the world | Scam detection, wired into the chain |
| Hero cycling words | Spain, Nigeria, Brazil | rug pulls, honeypots, fake tokens |
| Hero sub | The AI-native platform that automates cross-border tax compliance across 130+ jurisdictions. | A neural net compiled to logic gates on X Layer. Every token gets a verdict before you swap. |
| Hero button | Get a demo | Check a token |
| Logo row label | (trusted by) | see "Logo row" below |
| City carousel | Going global? We're already there. | New tokens launch every minute. We read each one. |
| Indirect Tax | Sell anywhere. Never file manually again. | Check any token. Never read a contract by hand again. |
| Input Tax | Reclaim the money hiding in your expenses | See the trap before you buy it |
| E-Invoicing | Mandate-ready in every format, in every country | One verdict: clear, risky or scam |
| Coming 2027 cards | Customs / Withholding Tax | Live alerts / Model market |
| AI engine | The first tax engine built on AI, not bolted on | The first detector that runs as a circuit, not a server |
| AI Research Engine / Local Rails | (names) | Ternary net / TapeOut circuits |
| Integrations | Keep your stack. Just add Sphere. | Keep your wallet. Just add Krisis. |
| Case study (Fyxer) | customer quote | How it works in 3 steps: features in, gates run, verdict onchain. No invented quote. |
| Tabs + country wheel | Built for everyone who crosses borders | Built for everyone who swaps on X Layer (tabs: Traders, Wallets, DEXs) |
| Acquire customers | Acquire customers. Not tax advisors. | Protect users. Not just your own trades. |
| Blog cards | Everything you need to navigate global tax compliance | Read the build: Gate notes from the hackathon |
| Closing | It shouldn't be your job to understand 190 tax systems.* / * That's ours. | It shouldn't be your job to read every token contract.* / * That's ours. |
| Footer | link columns, © 2026 Sphere | Product / Build / Links, © 2026 Krisis. Built for X Layer TapeOut. |

All new copy has no em dashes. Final wording gets one humanizer pass before it ships.

## Logo row (Ramp, Runway, Deel, ClickUp...)

Verdict: change the label to **"Built for the X Layer ecosystem"**, and plan to swap those 24 logos soon.

- "Future prospects" or any label still puts real companies' logos next to our name. Judges read that as a claim we can't back.
- Their logos are also Sphere's customer list, not ours. Same for the integrations tiles (Shopify, Stripe...).
- Swapping them is the one asset change I'd make: the same row, but with text chips (OKX Wallet, X Layer, TapeOut, Uniswap V3, wagmi). Your call; the plan above keeps them until you say so.

## Not in scope

- New sections, new images, new animations.
- `apps/web` (the checker app) stays as it is.

Ready for "go".
