// Starts the server over stdio like an agent would, against X Layer mainnet.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("an agent can list the tools and gets Scam for the rug", async () => {
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(
    new StdioClientTransport({
      command: "node",
      args: [new URL("../src/index.ts", import.meta.url).pathname],
    }),
  );
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), [
    "krisis_check_token",
    "krisis_is_deployer_marked",
    "krisis_recent_alerts",
  ]);
  const read = async (name: string, args: Record<string, unknown>) => {
    const r = await client.callTool({ name, arguments: args });
    return JSON.parse((r.content as { text: string }[])[0].text);
  };
  const rug = await read("krisis_check_token", {
    token: "0xbc0bf6bae45c4235ebc0e5725764790a1f271111",
  });
  assert.equal(rug.verdict, "scam");
  const marked = await read("krisis_is_deployer_marked", {
    deployer: "0x3E6a14DBFfA4Fe08Ac715124b688cA366e43AC1D",
  });
  assert.equal(marked.marked, true);
  const alerts = await read("krisis_recent_alerts", { limit: 2 });
  assert.equal(alerts.length, 2);
  const bad = await client.callTool({
    name: "krisis_check_token",
    arguments: { token: "not-an-address" },
  });
  assert.equal(bad.isError, true);
  console.log(JSON.stringify(rug, null, 1));
  await client.close();
});
