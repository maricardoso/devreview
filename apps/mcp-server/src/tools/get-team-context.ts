import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getSupabase } from "../db/supabase.js";

export function registerGetTeamContextTool(server: McpServer): void {
  server.registerTool(
    "devreview.get_team_context",
    {
      title: "[Config] Obter contexto do time",
      description:
        "Busca no Supabase os dados do time identificado por team_id.",
      inputSchema: {
        team_id: z
          .string()
          .uuid("team_id deve ser um UUID válido")
          .describe("ID UUID do time, correspondente ao campo id da tabela teams."),
      },
    },
    async ({ team_id }) => {
      const { data, error } = await getSupabase()
        .from("teams")
        .select("id, name, created_at")
        .eq("id", team_id)
        .maybeSingle();

      if (error) {
        throw new Error(`Falha ao buscar contexto do time: ${error.message}`);
      }
      if (!data) {
        throw new Error(`Time não encontrado: ${team_id}`);
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                teamId: data.id,
                teamName: data.name,
                createdAt: data.created_at,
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
