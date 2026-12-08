#!/usr/bin/env node
// Krisis as MCP tools, so any AI agent can ask for a verdict before it buys an X Layer token.
// Read-only: there is no key here, and nothing is signed or sent.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { krisis, MAINNET } from "@krisis/sdk/src/client.ts";

const k = krisis(process.env.KRISIS_RPC ?? MAINNET.rpc);
const address = z.string().regex(/^0x[0-9a-fA-F]{40}$/, "an 0x address");
const text = (value: unknown) => ({
  content: [
    {
      type: "text" as const,
      text: JSON.stringify(value, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2),
    },
  ],
});

const server = new McpServer({ name: "krisis", version: "1.0.0" });

server.registerTool(
  "krisis_check_token",
  {
    title: "Check an X Layer token",
    description:
      "Runs Krisis on an X Layer token: reads its code, test trades it in a call that always reverts, and asks the taped-out detector circuits. Returns clear, risky or scam with plain reasons. Call this before buying any X Layer token; do not buy on scam, and ask the user on risky.",
    inputSchema: { token: address.describe("The token contract address on X Layer") },
  },
  async ({ token }) => {
    const v = await k.check(token as `0x${string}`);
    return text({
      token: v.token,
      verdict: v.verdict,
      reasons: v.reasons,
      codeCanDo: v.features,
      checkedOnchain: `KrisisGuard ${MAINNET.guard} on X Layer (chain 196)`,
    });
  },
);

server.registerTool(
  "krisis_recent_alerts",
  {
    title: "Recent Krisis scam alerts",
    description:
      "The latest scam alerts Krisis posted onchain through TapeSend, newest first. Each names the token, its deployer and the transaction.",
    inputSchema: { limit: z.number().int().min(1).max(20).default(5) },
  },
  async ({ limit }) => text(await k.alerts(limit)),
);

server.registerTool(
  "krisis_is_deployer_marked",
  {
    title: "Is this deployer marked?",
    description:
      "True if Krisis has already flagged a token from this deployer. A marked deployer's next token starts flagged.",
    inputSchema: { deployer: address.describe("The deployer wallet address") },
  },
  async ({ deployer }) => text({ deployer, marked: await k.isMarked(deployer as `0x${string}`) }),
);

await server.connect(new StdioServerTransport());
