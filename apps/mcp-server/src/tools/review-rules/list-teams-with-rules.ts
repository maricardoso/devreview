import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getSupabase } from "../../db/supabase.js";

const pageSize = 1000;
const listTeamsWithRulesInputSchema = {};

export type TeamWithReviewRules = {
  team_id: string;
  team_name: string;
};

export async function listTeamsWithReviewRules(): Promise<
  TeamWithReviewRules[]
> {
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

  const teams = new Map<string, TeamWithReviewRules>();
  const uniqueTeamIds = [...teamIds];

  for (let index = 0; index < uniqueTeamIds.length; index += pageSize) {
    const batch = uniqueTeamIds.slice(index, index + pageSize);
    const { data, error } = await getSupabase()
      .from("teams")
      .select("id, name")
      .in("id", batch);

    if (error) {
      throw new Error(`Falha ao buscar nomes dos times: ${error.message}`);
    }

    for (const { id, name } of data) {
      teams.set(id, { team_id: id, team_name: name });
    }
  }

  if (teams.size !== teamIds.size) {
    throw new Error("Falha ao buscar nomes: um ou mais times não foram encontrados.");
  }

  return [...teams.values()].sort((a, b) =>
    a.team_id.localeCompare(b.team_id)
  );
}

export function registerListTeamsWithRulesTool(server: McpServer): void {
  server.registerTool(
    "devreview.list_teams_with_rules",
    {
      title: "[Config] Listar times com regras",
      description:
        "Retorna o UUID e o nome dos times que possuem regras cadastradas no Supabase, para usar nas tools de consulta. Inclui times com regras ativas ou inativas.",
      inputSchema: listTeamsWithRulesInputSchema,
    },
    async () => {
      const teams = await listTeamsWithReviewRules();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(teams, null, 2),
          },
        ],
      };
    }
  );
}
