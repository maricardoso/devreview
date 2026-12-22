import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { MOCK_RULES, TEAM_CONTEXT } from "../data/mocks.js";

const listRulesInputSchema = {
  category: z
    .enum(["style", "architecture", "security", "performance"])
    .optional(),
};

export function registerListRulesTool(server: McpServer): void {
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
}
