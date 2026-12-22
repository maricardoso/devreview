import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getSupabase } from "../../db/supabase.js";

const listRulesCategorySchema = z.enum([
  "style",
  "architecture",
  "security",
  "performance",
]);
const listRulesInputSchema = {
  team_id: z
    .string()
    .uuid("team_id deve ser um UUID válido")
    .describe("ID UUID do time, correspondente ao campo id da tabela teams."),
  category: listRulesCategorySchema.optional(),
};

export async function listReviewRules(
  team_id: string,
  category?: z.infer<typeof listRulesCategorySchema>
) {
  let query = getSupabase()
    .from("review_rules")
    .select("id, team_id, category, rule, severity, active")
    .eq("team_id", team_id)
    .order("severity");

  if (category) query = query.eq("category", category);

  const { data, error } = await query;
  if (error) {
    throw new Error(`Falha ao listar regras de review: ${error.message}`);
  }

  return {
    teamId: team_id,
    count: data.length,
    rules: data.map((rule) => ({
      id: rule.id,
      teamId: rule.team_id,
      category: rule.category,
      rule: rule.rule,
      severity: rule.severity,
      active: rule.active,
    })),
  };
}

export function registerListRulesTool(server: McpServer): void {
  server.registerTool(
    "devreview.list_rules",
    {
      title: "[Review] Listar regras do time",
      description:
        "Lista no Supabase as regras de review do time informado, opcionalmente filtradas por categoria.",
      inputSchema: listRulesInputSchema,
    },
    async ({ team_id, category }) => {
      const result = await listReviewRules(team_id, category);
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
