import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getSupabase } from "../db/supabase.js";

const pageSize = 1000;

const listTeamPullRequestsInputSchema = {
  team_id: z
    .string()
    .uuid("team_id deve ser um UUID válido")
    .describe("ID UUID do time, correspondente ao campo id da tabela teams."),
};

export type ListTeamPullRequestsInput = {
  team_id: z.infer<typeof listTeamPullRequestsInputSchema.team_id>;
};

/** Lists all pull requests recorded in the team's review history. */
export async function listTeamPullRequests({
  team_id: teamId,
}: ListTeamPullRequestsInput) {
  const pullRequests = [];
  let from = 0;

  while (true) {
    const { data, error } = await getSupabase()
      .from("review_history")
      .select(
        "pr_url, pr_number, repo, issues_found, reviewed_at, review_summary"
      )
      .eq("team_id", teamId)
      .order("reviewed_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error(`Falha ao buscar PRs do time: ${error.message}`);
    }

    pullRequests.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return {
    team_id: teamId,
    count: pullRequests.length,
    pull_requests: pullRequests,
  };
}

/** Registers the tool for listing pull requests recorded for a team. */
export function registerListTeamPullRequestsTool(server: McpServer): void {
  server.registerTool(
    "list_team_pull_requests",
    {
      title: "[Review] Listar PRs do time",
      description:
        "Lista todos os PRs registrados no histórico de reviews do time identificado por team_id. Retorna URL, número, repositório, quantidade de problemas encontrados, data e resumo da review. Inclui apenas PRs já registrados em review_history; não consulta o GitHub.",
      inputSchema: listTeamPullRequestsInputSchema,
    },
    async (input: ListTeamPullRequestsInput) => {
      const result = await listTeamPullRequests(input);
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
