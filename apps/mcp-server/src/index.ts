import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import dotenv from "dotenv";
import { registerTools } from "./tools/index.js";

const server = new McpServer(
  {
    name: "devreview-mcp",
    version: "1.0.0",
  },
  {
    instructions:
      "Servidor MCP minimo do DevReview. Nesta fase, todas as ferramentas usam dados locais mockados.",
  }
);

registerTools(server);

const rootEnvPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../.env"
);

async function main(): Promise<void> {
  if (existsSync(rootEnvPath)) {
    const { error } = dotenv.config({ path: rootEnvPath });
    if (error) throw error;
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Falha desconhecida ao iniciar o servidor MCP";
  process.stderr.write(`[devreview-mcp] ${message}\n`);
  process.exitCode = 1;
});
