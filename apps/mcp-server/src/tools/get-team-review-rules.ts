import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { MOCK_RULES } from "../data/mocks.js";

const ruleCategorySchema = z.enum([
  "style",
  "architecture",
  "security",
  "performance",
]);
const ruleSeveritySchema = z.enum(["error", "warning", "info"]);
const getTeamReviewRulesInputSchema = {
  team_id: z
    .string()
    .uuid("team_id deve ser um UUID válido")
    .describe("ID UUID do time, correspondente ao campo id da tabela teams."),
  category: ruleCategorySchema
    .optional()
    .describe(
      "Filtra as regras ativas pela categoria informada. Valores aceitos: style, architecture, security ou performance. Se omitida, retorna regras de todas as categorias."
    ),
  severity: ruleSeveritySchema
    .optional()
    .describe(
      "Filtra as regras ativas pela severidade. error = must fix (correção obrigatória); warning = should fix (deve ser corrigido); info = good to have (melhoria desejável). Se omitida, retorna regras de todas as severidades."
    ),
};
type GetTeamReviewRulesInput = {
  team_id: z.infer<typeof getTeamReviewRulesInputSchema.team_id>;
  category?: z.infer<typeof ruleCategorySchema>;
  severity?: z.infer<typeof ruleSeveritySchema>;
};

export function registerGetTeamReviewRulesTool(server: McpServer): void {
  server.registerTool(
    "get_team_review_rules",
    {
      title: "Obter regras de review do time",
      description:
        "Busca as regras de code review ativas do time identificado por team_id. Use antes de revisar um PR para saber quais padrões aplicar. Aceita filtros opcionais category (style, architecture, security ou performance) e severity (error, warning ou info), podendo combiná-los. Agrupa o resultado por categoria e severidade; sem filtros, retorna todas as regras ativas do time.",
      inputSchema: getTeamReviewRulesInputSchema,
    },
    async ({ team_id, category, severity }: GetTeamReviewRulesInput) => {
      const rules = MOCK_RULES.filter(
        (rule) =>
          rule.teamId === team_id &&
          rule.active &&
          (category === undefined || rule.category === category) &&
          (severity === undefined || rule.severity === severity)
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
