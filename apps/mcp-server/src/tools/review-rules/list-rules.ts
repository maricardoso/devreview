import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { MOCK_RULES, TEAM_CONTEXT } from "../../data/mocks.js";

const listRulesCategorySchema = z.enum([
  "style",
  "architecture",
  "security",
  "performance",
]);
const listRulesInputSchema = {
  category: listRulesCategorySchema.optional(),
};

export function listReviewRules(
  category?: z.infer<typeof listRulesCategorySchema>
) {
  const rules = category
    ? MOCK_RULES.filter((rule) => rule.category === category)
    : [...MOCK_RULES];

  return {
    teamId: TEAM_CONTEXT.teamId,
    count: rules.length,
    rules,
  };
}

export function registerListRulesTool(server: McpServer): void {
  server.registerTool(
    "devreview.list_rules",
    {
      title: "Listar regras mockadas",
      description:
        "Lista as regras de review do time demo, opcionalmente filtradas por categoria.",
      inputSchema: listRulesInputSchema,
    },
    async ({ category }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(listReviewRules(category), null, 2),
        },
      ],
    })
  );
}
