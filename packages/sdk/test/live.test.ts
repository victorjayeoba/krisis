// Runs against X Layer mainnet: pnpm --dir packages/sdk test:live
import assert from "node:assert/strict";
import { test } from "node:test";
import { krisis } from "../src/client.ts";

const k = krisis();

test("the rug, the honeypot and USDT0 get the verdicts the site shows", async () => {
  const rug = await k.check("0xbc0bf6bae45c4235ebc0e5725764790a1f271111");
  assert.equal(rug.verdict, "scam");
  assert.ok(rug.features.includes("It can block wallets from moving tokens"));
  const honeypot = await k.check("0x13e69129a41f59A17103aA29CE2fBCe72ECD7999");
  assert.equal(honeypot.verdict, "scam");
  assert.equal(honeypot.reasons[0], "We bought it in a test trade but could not sell it back.");
  const usdt0 = await k.check("0x779Ded0c9e1022225f8E0630b35a9b54bE713736");
  assert.equal(usdt0.verdict, "clear");
});

test("the rug's deployer is marked, an unrelated one is not", async () => {
  assert.equal(await k.isMarked("0x3E6a14DBFfA4Fe08Ac715124b688cA366e43AC1D"), true);
  assert.equal(await k.isMarked("0x4DFF9b5b0143E642a3F63a5bcf2d1C328e600bf8"), false);
});

test("alerts come back newest first with readable subjects", async () => {
  const alerts = await k.alerts(3);
  assert.equal(alerts.length, 3);
  assert.ok(alerts[0].index > alerts[2].index);
  assert.match(alerts[0].subject, /^Krisis: scam token 0x/);
});
