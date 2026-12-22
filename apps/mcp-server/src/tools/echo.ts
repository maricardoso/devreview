import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const echoInputSchema = {
  text: z
    .string()
    .trim()
    .min(1, "O texto nao pode ficar vazio")
    .describe("Texto não vazio a ser devolvido; espaços externos são removidos."),
  metadata: z
    .record(z.string())
    .optional()
    .describe("Metadados opcionais como pares de chave e valor em texto."),
};

export function registerEchoTool(server: McpServer): void {
  server.registerTool(
    "devreview.test_echo",
    {
      title: "[Dev] Testar integração MCP com eco de entrada",
      description:
        "Tool utilitária de diagnóstico para confirmar que um cliente consegue chamar o servidor MCP e receber uma resposta. Devolve o texto informado, após remover espaços externos, e os metadados; se omitidos, retorna metadados vazios. Use somente para testar a integração ou demonstrar a validação de entrada. Não consulta nem altera dados do DevReview ou do Supabase.",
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
