import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getSupabase } from "../db/supabase.js";
import { createCacheKey, getCachedResult, setCachedResult } from "../db/cache.js";
import { withTimeout } from "../db/timeout.js";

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

const adrStatusSchema = z.enum(["proposed", "accepted", "deprecated"]);

const createAdrInputSchema = {
  team_id: z.string().uuid("team_id deve ser um UUID válido"),
  title: z.string().trim().min(1, "title é obrigatório"),
  context: z.string().trim().min(1, "context é obrigatório"),
  decision: z.string().trim().min(1, "decision é obrigatório"),
  status: adrStatusSchema.optional().default("proposed"),
};

export type CreateAdrInput = {
  team_id: z.infer<typeof createAdrInputSchema.team_id>;
  title: z.infer<typeof createAdrInputSchema.title>;
  context: z.infer<typeof createAdrInputSchema.context>;
  decision: z.infer<typeof createAdrInputSchema.decision>;
  status: z.infer<typeof adrStatusSchema>;
};

const updateAdrInputSchema = {
  id: z.string().uuid("id deve ser um UUID válido"),
  title: z.string().trim().min(1, "title é obrigatório").optional(),
  context: z.string().trim().min(1, "context é obrigatório").optional(),
  decision: z.string().trim().min(1, "decision é obrigatório").optional(),
  status: adrStatusSchema.optional(),
};

export type UpdateAdrInput = {
  id: z.infer<typeof updateAdrInputSchema.id>;
  title?: z.infer<typeof updateAdrInputSchema.title>;
  context?: z.infer<typeof updateAdrInputSchema.context>;
  decision?: z.infer<typeof updateAdrInputSchema.decision>;
  status?: z.infer<typeof adrStatusSchema>;
};

const deleteAdrInputSchema = {
  id: z.string().uuid("id deve ser um UUID válido"),
};

export type DeleteAdrInput = {
  id: z.infer<typeof deleteAdrInputSchema.id>;
};

export async function searchTeamAdrs({
  team_id,
  keyword,
}: SearchTeamAdrsInput) {
  const cacheType = "accepted_team_adrs";
  const cacheKey = createCacheKey(cacheType, team_id, keyword);
  const cached = await withTimeout(
    getCachedResult<{ adrs: unknown[]; count: number }>(cacheKey, cacheType, team_id)
  );
  if (cached) return cached;

  const { data, error } = await withTimeout(
    getSupabase()
      .from("adrs")
      .select("title, decision, status")
      .eq("team_id", team_id)
      .eq("status", "accepted")
      .or(`title.ilike.%${keyword}%,decision.ilike.%${keyword}%`)
  );

  if (error) {
    throw new Error(`Falha ao buscar ADRs: ${error.message}`);
  }

  const result = {
    adrs: data ?? [],
    count: data?.length ?? 0,
  };
  await setCachedResult(cacheKey, cacheType, team_id, result);
  return result;
}

export async function createAdr(input: CreateAdrInput) {
  const supabase = getSupabase();
  const { data: team, error: teamError } = await supabase
    .from("teams")
    .select("id")
    .eq("id", input.team_id)
    .maybeSingle();
  if (teamError) throw new Error(`Falha ao validar o time: ${teamError.message}`);
  if (!team) throw new Error("Time não encontrado.");

  const { data, error } = await supabase
    .from("adrs")
    .insert({
      team_id: input.team_id,
      title: input.title,
      context: input.context,
      decision: input.decision,
      status: input.status,
    })
    .select("*")
    .single();
  if (error) throw new Error(`Falha ao criar ADR: ${error.message}`);
  return { adr: data };
}

export async function updateAdr(input: UpdateAdrInput) {
  const payload: Record<string, string> = {};
  if (input.title !== undefined) payload.title = input.title;
  if (input.context !== undefined) payload.context = input.context;
  if (input.decision !== undefined) payload.decision = input.decision;
  if (input.status !== undefined) payload.status = input.status;
  if (Object.keys(payload).length === 0) throw new Error("Informe ao menos um campo para atualizar.");

  const supabase = getSupabase();
  const { data: existing, error: existingError } = await supabase
    .from("adrs")
    .select("id")
    .eq("id", input.id)
    .maybeSingle();
  if (existingError) throw new Error(`Falha ao localizar ADR: ${existingError.message}`);
  if (!existing) throw new Error("ADR não encontrada.");

  const { data, error } = await supabase
    .from("adrs")
    .update(payload)
    .eq("id", input.id)
    .select("*")
    .single();
  if (error) throw new Error(`Falha ao atualizar ADR: ${error.message}`);
  return { adr: data };
}

export async function deleteAdr(input: DeleteAdrInput) {
  const supabase = getSupabase();
  const { data: existing, error: existingError } = await supabase
    .from("adrs")
    .select("id")
    .eq("id", input.id)
    .maybeSingle();
  if (existingError) throw new Error(`Falha ao localizar ADR: ${existingError.message}`);
  if (!existing) throw new Error("ADR não encontrada.");

  const { error } = await supabase.from("adrs").delete().eq("id", input.id);
  if (error) throw new Error(`Falha ao excluir ADR: ${error.message}`);
  return { deleted: true, id: input.id };
}

export function registerAdrTools(server: McpServer): void {
  server.registerTool(
    "search_team_adrs",
    {
      title: "[ADR] Buscar ADRs do time",
      description:
        "Busca no Supabase ADRs aceitas do time identificado por team_id, correspondentes ao termo no título ou na decisão. Use quando um PR envolver uma decisão arquitetural já aceita.",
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

  server.registerTool(
    "create_adr",
    {
      title: "[ADR] Criar ADR",
      description: "Cria uma ADR no time informado e atribui a autoria ao administrador usado pelo servidor MCP.",
      inputSchema: createAdrInputSchema,
    },
    async (input: CreateAdrInput) => ({
      content: [{ type: "text", text: JSON.stringify(await createAdr(input), null, 2) }],
    })
  );

  server.registerTool(
    "update_adr",
    {
      title: "[ADR] Atualizar ADR",
      description: "Atualiza título, contexto, decisão ou status de uma ADR. A autoria não pode ser alterada.",
      inputSchema: updateAdrInputSchema,
    },
    async (input: UpdateAdrInput) => ({
      content: [{ type: "text", text: JSON.stringify(await updateAdr(input), null, 2) }],
    })
  );

  server.registerTool(
    "delete_adr",
    {
      title: "[ADR] Excluir ADR",
      description: "Exclui permanentemente uma ADR pelo UUID.",
      inputSchema: deleteAdrInputSchema,
    },
    async (input: DeleteAdrInput) => ({
      content: [{ type: "text", text: JSON.stringify(await deleteAdr(input), null, 2) }],
    })
  );
}
