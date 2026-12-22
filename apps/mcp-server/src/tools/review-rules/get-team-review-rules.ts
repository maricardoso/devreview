import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getSupabase } from "../../db/supabase.js";

type ReviewRule = {
  id: string;
  team_id: string;
  category: z.infer<typeof ruleCategorySchema>;
  rule: string;
  severity: Exclude<z.infer<typeof ruleSeveritySchema>, "">;
  active: boolean;
};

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
export type GetTeamReviewRulesInput = {
  team_id: z.infer<typeof getTeamReviewRulesInputSchema.team_id>;
  category?: z.infer<typeof ruleCategorySchema>;
  severity?: z.infer<typeof ruleSeveritySchema>;
  limit?: z.input<typeof ruleLimitSchema>;
};

export async function getTeamReviewRules({
  team_id,
  category,
  severity,
  limit = 20,
}: GetTeamReviewRulesInput) {
  let query = getSupabase()
    .from("review_rules")
    .select("id, team_id, category, rule, severity, active")
    .eq("team_id", team_id)
    .eq("active", true)
    .order("severity")
    .limit(limit);

  if (category) query = query.eq("category", category);
  if (severity) query = query.eq("severity", severity);

  const { data, error } = await query;
  if (error) {
    throw new Error(`Falha ao buscar regras de review: ${error.message}`);
  }

  const limitedRules: ReviewRule[] = data.map((rule) => ({
    ...rule,
    category: rule.category as ReviewRule["category"],
    severity: rule.severity as ReviewRule["severity"],
  }));
  const rulesByCategory: Record<
    string,
    Record<
      string,
      (Omit<ReviewRule, "team_id"> & { teamId: string })[]
    >
  > = {};

  for (const rule of limitedRules) {
    const categoryRules = (rulesByCategory[rule.category] ??= {});
    const severityRules = (categoryRules[rule.severity] ??= []);
    const { team_id, ...publicRule } = rule;
    severityRules.push({ ...publicRule, teamId: team_id });
  }

  return {
    team_id,
    count: limitedRules.length,
    rules_by_category: rulesByCategory,
  };
}

export function registerGetTeamReviewRulesTool(server: McpServer): void {
  server.registerTool(
    "get_team_review_rules",
    {
      title: "Obter regras de review do time",
      description:
        "Busca no Supabase as regras de code review ativas do time identificado por team_id. Use antes de revisar um PR para saber quais padrões aplicar. Aceita filtros opcionais category (style, architecture, security ou performance) e severity (error, warning ou info), podendo combiná-los, e limit para limitar a quantidade retornada (inteiro de 1 a 50, padrão 20). Agrupa o resultado por categoria e severidade.",
      inputSchema: getTeamReviewRulesInputSchema,
    },
    async (input: GetTeamReviewRulesInput) => {
      const result = await getTeamReviewRules(input);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    }
  );
}
