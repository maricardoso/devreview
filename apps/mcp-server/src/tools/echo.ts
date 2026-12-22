import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const echoInputSchema = {
  text: z.string().trim().min(1, "O texto nao pode ficar vazio"),
  metadata: z.record(z.string()).optional(),
};

export function registerEchoTool(server: McpServer): void {
  server.registerTool(
    "devreview.echo",
    {
      title: "Echo",
      description:
        "Valida e devolve um texto com metadados opcionais para demonstrar entrada e validacao Zod.",
      inputSchema: echoInputSchema,
    },
    async ({ text, metadata }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              text,
              metadata: metadata ?? {},
            },
            null,
            2
          ),
        },
      ],
    })
  );
}
