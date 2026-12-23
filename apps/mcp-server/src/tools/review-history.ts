import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getSupabase } from "../db/supabase.js";
import { withTimeout } from "../db/timeout.js";

const reviewHistoryInputSchema = {
  team_id: z
    .string()
    .uuid("team_id deve ser um UUID válido")
    .describe("UUID do time autorizado em MCP_REVIEW_HISTORY_ALLOWED_TEAM_IDS."),
  pr_url: z
    .string()
    .url("pr_url deve ser uma URL válida")
    .describe("URL HTTPS canônica do pull request no GitHub."),
  pr_number: z
    .number()
    .int("pr_number deve ser um inteiro")
    .positive("pr_number deve ser maior que zero")
    .describe("Número do pull request."),
  repo: z
    .string()
    .min(1, "repo não pode ser vazio")
    .max(255, "repo deve ter no máximo 255 caracteres")
    .regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/, "repo deve usar owner/repo")
    .describe("Repositório GitHub no formato owner/repo."),
  review_summary: z
    .string()
    .trim()
    .min(1, "review_summary não pode ser vazio")
    .max(10_000, "review_summary deve ter no máximo 10000 caracteres")
    .describe("Resumo conciso do resultado publicado no pull request."),
  issues_found: z
    .number()
    .int("issues_found deve ser um inteiro")
    .min(0, "issues_found não pode ser negativo")
    .describe("Quantidade total de findings identificados no review."),
};

export type LogReviewInput = {
  team_id: z.infer<typeof reviewHistoryInputSchema.team_id>;
  pr_url: z.infer<typeof reviewHistoryInputSchema.pr_url>;
  pr_number: z.infer<typeof reviewHistoryInputSchema.pr_number>;
  repo: z.infer<typeof reviewHistoryInputSchema.repo>;
  review_summary: z.infer<typeof reviewHistoryInputSchema.review_summary>;
  issues_found: z.infer<typeof reviewHistoryInputSchema.issues_found>;
};

function getAllowedTeamIds(): Set<string> {
  const configured = process.env.MCP_REVIEW_HISTORY_ALLOWED_TEAM_IDS;
  if (!configured?.trim()) {
    throw new Error(
      "MCP_REVIEW_HISTORY_ALLOWED_TEAM_IDS deve conter os UUIDs autorizados para registrar reviews."
    );
  }

  const teamIds = configured.split(",").map((teamId) => teamId.trim());
  const invalidTeamId = teamIds.find(
    (teamId) => !z.string().uuid().safeParse(teamId).success
  );
  if (invalidTeamId) {
    throw new Error(
      "MCP_REVIEW_HISTORY_ALLOWED_TEAM_IDS contém um UUID inválido."
    );
  }

  return new Set(teamIds.map((teamId) => teamId.toLowerCase()));
}

function validatePullRequestIdentity({
  pr_url,
  pr_number,
  repo,
}: Pick<LogReviewInput, "pr_url" | "pr_number" | "repo">): void {
  let url: URL;
  try {
    url = new URL(pr_url);
  } catch {
    throw new Error("pr_url deve ser uma URL válida de pull request.");
  }

  const match = url.pathname.match(
    /^\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/([1-9]\d*)\/?$/
  );
  if (
    url.protocol !== "https:" ||
    url.hostname !== "github.com" ||
    url.port ||
    url.href !== pr_url ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !match ||
    `${match[1]}/${match[2]}` !== repo ||
    Number(match[3]) !== pr_number
  ) {
    throw new Error(
      "pr_url, repo e pr_number devem identificar o mesmo pull request canônico do github.com."
    );
  }
}

export async function logReview(input: LogReviewInput) {
  validatePullRequestIdentity(input);

  const allowedTeamIds = getAllowedTeamIds();
  if (!allowedTeamIds.has(input.team_id.toLowerCase())) {
    throw new Error(
      "team_id não está autorizado por MCP_REVIEW_HISTORY_ALLOWED_TEAM_IDS."
    );
  }

  const { data, error } = await withTimeout(
    getSupabase()
      .from("review_history")
      .insert([
        {
          team_id: input.team_id,
          pr_url: input.pr_url,
          pr_number: input.pr_number,
          repo: input.repo,
          review_summary: input.review_summary,
          issues_found: input.issues_found,
        },
      ])
      .select("id, reviewed_at")
      .single()
  );

  if (error) {
    throw new Error(`Falha ao registrar histórico de review: ${error.message}`);
  }
  if (!data) {
    throw new Error(
      "Falha ao registrar histórico de review: o Supabase não retornou o registro criado."
    );
  }

  return {
    logged: true,
    id: data.id,
    reviewed_at: data.reviewed_at,
  };
}

export function registerReviewHistoryTools(server: McpServer): void {
  server.registerTool(
    "log_review",
    {
      title: "[Review] Registrar review",
      description:
        "Registra no Supabase o resumo de um review publicado. Aceita somente times configurados em MCP_REVIEW_HISTORY_ALLOWED_TEAM_IDS.",
      inputSchema: reviewHistoryInputSchema,
    },
    async (input: LogReviewInput) => {
      const result = await logReview(input);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result),
          },
        ],
      };
    }
  );
}
