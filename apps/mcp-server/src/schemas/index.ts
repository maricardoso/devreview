import { z } from "zod";

export const ruleCategorySchema = z.enum([
  "style",
  "architecture",
  "security",
  "performance",
]);

export const listRulesInputSchema = {
  category: ruleCategorySchema.optional(),
};
export const getTeamReviewRulesInputSchema = {
  team_id: z
    .string()
    .uuid("team_id deve ser um UUID valido")
    .describe("UUID do time (da tabela teams)"),
};

export const echoInputSchema = {
  text: z.string().trim().min(1, "O texto nao pode ficar vazio"),
  metadata: z.record(z.string()).optional(),
};
