import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { MOCK_RULES } from "../data/mocks.js";

const ruleCategorySchema = z.enum([
  "style",
  "architecture",
  "security",
  "performance",
  "",
]);
const ruleSeveritySchema = z.enum(["error", "warning", "info", ""]);
const ruleLimitSchema = z.number().int().min(1).max(50).default(20);
const getTeamReviewRulesInputSchema = {
  team_id: z
    .string()
    .uuid("team_id deve ser um UUID válido")
    .describe("ID UUID do time, correspondente ao campo id da tabela teams."),
  category: ruleCategorySchema
    .optional()
    .describe(
      "Filtra as regras ativas pela categoria informada. Valores aceitos: style, architecture, security ou performance. Se omitida ou vazia, retorna regras de todas as categorias."
    ),
  severity: ruleSeveritySchema
    .optional()
    .describe(
      "Filtra as regras ativas pela severidade. error = must fix (correção obrigatória); warning = should fix (deve ser corrigido); info = good to have (melhoria desejável). Se omitida ou vazia, retorna regras de todas as severidades."
    ),
  limit: ruleLimitSchema.describe(
    "Número máximo de regras retornadas, entre 1 e 50. Padrão: 20."
  ),
};
type GetTeamReviewRulesInput = {
  team_id: z.infer<typeof getTeamReviewRulesInputSchema.team_id>;
  category?: z.infer<typeof ruleCategorySchema>;
  severity?: z.infer<typeof ruleSeveritySchema>;
  limit?: z.input<typeof ruleLimitSchema>;
};

export function registerGetTeamReviewRulesTool(server: McpServer): void {
  server.registerTool(
    "get_team_review_rules",
    {
      title: "Obter regras de review do time",
      description:
        "Busca as regras de code review ativas do time identificado por team_id. Use antes de revisar um PR para saber quais padrões aplicar. Aceita filtros opcionais category (style, architecture, security ou performance) e severity (error, warning ou info), podendo combiná-los, e limit para limitar a quantidade retornada (inteiro de 1 a 50, padrão 20). Agrupa o resultado por categoria e severidade.",
      inputSchema: getTeamReviewRulesInputSchema,
    },
    async ({
      team_id,
      category,
      severity,
      limit = 20,
    }: GetTeamReviewRulesInput) => {
      const noJsonReplacer = null;
      const prettyPrintIndentationSpaces = 2;
      const teamRules = MOCK_RULES.filter((rule) => rule.teamId === team_id);
      const activeRules = teamRules.filter((rule) => rule.active);
      const categoryFilteredRules =
        category === undefined || category === ""
          ? activeRules
          : activeRules.filter((rule) => rule.category === category);
      const severityFilteredRules =
        severity === undefined || severity === ""
          ? categoryFilteredRules
          : categoryFilteredRules.filter((rule) => rule.severity === severity);
      const limitedRules = severityFilteredRules.slice(0, limit);
      const rulesByCategory: Record<
        string,
        Record<string, (typeof limitedRules)[number][]>
      > = {};

      for (const rule of limitedRules) {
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
                count: limitedRules.length,
                rules_by_category: rulesByCategory,
              },
              noJsonReplacer,
              prettyPrintIndentationSpaces
            ),
          },
        ],
      };
    }
  );
}
