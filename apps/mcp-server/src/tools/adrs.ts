import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getSupabase } from "../db/supabase.js";

const searchTeamAdrsInputSchema = {
  team_id: z
    .string()
    .uuid("team_id deve ser um UUID válido")
    .describe("ID UUID do time, correspondente ao campo id da tabela teams."),
  keyword: z
    .string()
    .min(2, "keyword deve ter pelo menos 2 caracteres")
    .describe(
      'Termo buscado no título e na decisão das ADRs aceitas (ex.: "redux", "cache", "auth").'
    ),
};

export type SearchTeamAdrsInput = {
  team_id: z.infer<typeof searchTeamAdrsInputSchema.team_id>;
  keyword: z.infer<typeof searchTeamAdrsInputSchema.keyword>;
};

export async function searchTeamAdrs({
  team_id,
  keyword,
}: SearchTeamAdrsInput) {
  const { data, error } = await getSupabase()
    .from("adrs")
    .select("title, decision, status")
    .eq("team_id", team_id)
    .eq("status", "accepted")
    .or(`title.ilike.%${keyword}%,decision.ilike.%${keyword}%`);

  if (error) {
    throw new Error(`Falha ao buscar ADRs: ${error.message}`);
  }

  return {
    adrs: data ?? [],
    count: data?.length ?? 0,
  };
}

export function registerAdrTools(server: McpServer): void {
  server.registerTool(
    "search_team_adrs",
    {
      title: "Buscar ADRs do time",
      description:
        "Busca no Supabase ADRs aceitas do time identificado por team_id, correspondentes ao termo no título ou na decisão. Use quando um PR envolver questões arquiteturais, como gerenciamento de estado, autenticação ou cache.",
      inputSchema: searchTeamAdrsInputSchema,
    },
    async (input: SearchTeamAdrsInput) => {
      const result = await searchTeamAdrs(input);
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
