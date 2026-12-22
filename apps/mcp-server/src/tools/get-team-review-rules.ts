import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { MOCK_RULES } from "../data/mocks.js";

const getTeamReviewRulesInputSchema = {
  team_id: z
    .string()
    .uuid("team_id deve ser um UUID valido")
    .describe("UUID do time (da tabela teams)"),
};
type GetTeamReviewRulesInput = {
  team_id: z.infer<typeof getTeamReviewRulesInputSchema.team_id>;
};

export function registerGetTeamReviewRulesTool(server: McpServer): void {
  server.registerTool(
    "get_team_review_rules",
    {
      title: "Obter regras de review do time",
      description:
        "Use ao revisar um PR para consultar as regras ativas de code review do time. Retorna somente regras ativas, agrupadas por categoria e severidade.",
      inputSchema: getTeamReviewRulesInputSchema,
    },
    async ({ team_id }: GetTeamReviewRulesInput) => {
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
}
