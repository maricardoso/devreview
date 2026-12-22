import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getSupabase } from "../db/supabase.js";
import { withTimeout } from "../db/timeout.js";

const getReviewMetricsDaysSchema = z
  .number()
  .int("days deve ser um inteiro")
  .min(7, "days deve ser maior ou igual a 7")
  .max(90, "days deve ser menor ou igual a 90")
  .default(30);

const getReviewMetricsInputSchema = {
  team_id: z
    .string()
    .uuid("team_id deve ser um UUID válido")
    .describe("ID UUID do time, correspondente ao campo id da tabela teams."),
  days: getReviewMetricsDaysSchema.describe(
    "Período da métrica em dias, entre 7 e 90. Padrão: 30."
  ),
};

export type GetReviewMetricsInput = {
  team_id: z.infer<typeof getReviewMetricsInputSchema.team_id>;
  days?: z.input<typeof getReviewMetricsDaysSchema>;
};

type ReviewMetricRow = {
  repo: string;
  issues_found: number;
  reviewed_at: string;
};

export async function getReviewMetrics({
  team_id,
  days = 30,
}: GetReviewMetricsInput) {
  const now = new Date();
  const startDate = new Date(now);
  startDate.setUTCDate(startDate.getUTCDate() - days);

  const { data, error } = await withTimeout(
    getSupabase()
      .from("review_history")
      .select("repo, issues_found, reviewed_at")
      .eq("team_id", team_id)
      .gte("reviewed_at", startDate.toISOString())
      .lte("reviewed_at", now.toISOString())
      .order("reviewed_at", { ascending: false })
  );

  if (error) {
    throw new Error(`Falha ao buscar métricas de review: ${error.message}`);
  }

  const reviews = (data ?? []) as ReviewMetricRow[];
  const totalIssues = reviews.reduce(
    (total, review) => total + (review.issues_found ?? 0),
    0
  );
  const repositoryCounts = new Map<string, number>();

  for (const review of reviews) {
    repositoryCounts.set(
      review.repo,
      (repositoryCounts.get(review.repo) ?? 0) + 1
    );
  }

  const topRepositories = [...repositoryCounts.entries()]
    .sort(
      ([repoA, countA], [repoB, countB]) =>
        countB - countA || repoA.localeCompare(repoB)
    )
    .slice(0, 3)
    .map(([repo, reviewCount]) => ({ repo, reviewCount }));

  return {
    team_id,
    period_days: days,
    period_start: startDate.toISOString(),
    period_end: now.toISOString(),
    total_reviews: reviews.length,
    average_issues_per_review:
      reviews.length === 0
        ? 0
        : Number((totalIssues / reviews.length).toFixed(1)),
    top_repositories: topRepositories,
  };
}

export function registerGetReviewMetricsTool(server: McpServer): void {
  server.registerTool(
    "get_review_metrics",
    {
      title: "[Review] Obter métricas de review",
      description:
        "Obtém no Supabase as métricas de code review do time em um período de 7 a 90 dias. Retorna total de revisões, média de problemas por revisão e os três repositórios com mais revisões.",
      inputSchema: getReviewMetricsInputSchema,
    },
    async (input: GetReviewMetricsInput) => {
      const result = await getReviewMetrics(input);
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
