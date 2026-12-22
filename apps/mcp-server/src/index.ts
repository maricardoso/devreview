import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import dotenv from "dotenv";
import {
  echoInputSchema,
  getTeamReviewRulesInputSchema,
  listRulesInputSchema,
} from "./schemas.js";
import { MOCK_RULES, TEAM_CONTEXT } from "./mocks.js";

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

const rootEnvPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../.env"
);

server.registerTool(
  "devreview.list_rules",
  {
    title: "Listar regras mockadas",
    description:
      "Lista as regras de review do time demo, opcionalmente filtradas por categoria.",
    inputSchema: listRulesInputSchema,
  },
  async ({ category }) => {
    const rules = category
      ? MOCK_RULES.filter((rule) => rule.category === category)
      : [...MOCK_RULES];

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              teamId: TEAM_CONTEXT.teamId,
              count: rules.length,
              rules,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.registerTool(
  "get_team_review_rules",
  {
    title: "Obter regras de review do time",
    description:
      "Use ao revisar um PR para consultar as regras ativas de code review do time. Retorna somente regras ativas, agrupadas por categoria e severidade.",
    inputSchema: getTeamReviewRulesInputSchema,
  },
  async ({ team_id }) => {
    const rules = MOCK_RULES.filter(
      (rule) => rule.teamId === team_id && rule.active
    );
    const rulesByCategory: Record<
      string,
      Record<string, (typeof rules)[number][]>
    > = {};

    for (const rule of rules) {
      const categoryRules = (rulesByCategory[rule.category] ??= {});
      const severityRules = (categoryRules[rule.severity] ??= []);
      severityRules.push(rule);
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              team_id,
              count: rules.length,
              rules_by_category: rulesByCategory,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.registerTool(
  "devreview.echo",
  {
    title: "Echo",
    description:
      "Valida e devolve um texto com metadados opcionais para demonstrar entrada e validacao Zod.",
    inputSchema: echoInputSchema,
  },
  async ({ text, metadata }) => {
    return {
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
    };
  }
);

server.registerTool(
  "devreview.get_team_context",
  {
    title: "Obter contexto do time",
    description: "Retorna o contexto mockado do time demo do DevReview.",
  },
  async () => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(TEAM_CONTEXT, null, 2),
        },
      ],
    };
  }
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
