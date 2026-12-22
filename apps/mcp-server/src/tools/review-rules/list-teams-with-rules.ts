import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getSupabase } from "../../db/supabase.js";

const pageSize = 1000;
const listTeamsWithRulesInputSchema = {};

export async function listTeamsWithReviewRules(): Promise<string[]> {
  const teamIds = new Set<string>();
  let from = 0;

  while (true) {
    const { data, error } = await getSupabase()
      .from("review_rules")
      .select("team_id")
      .order("team_id")
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error(`Falha ao listar times com regras: ${error.message}`);
    }

    for (const { team_id } of data) {
      teamIds.add(team_id);
    }

    if (data.length < pageSize) break;
    from += pageSize;
  }

  return [...teamIds].sort();
}

export function registerListTeamsWithRulesTool(server: McpServer): void {
  server.registerTool(
    "devreview.list_teams_with_rules",
    {
      title: "Listar UUIDs de times com regras",
      description:
        "Retorna somente os UUIDs dos times que possuem regras cadastradas no Supabase, para usar nas tools de consulta. Inclui regras ativas e inativas.",
      inputSchema: listTeamsWithRulesInputSchema,
    },
    async () => {
      const teamIds = await listTeamsWithReviewRules();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(teamIds, null, 2),
          },
        ],
      };
    }
  );
}
