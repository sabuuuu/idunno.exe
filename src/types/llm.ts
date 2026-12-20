import { z } from "zod";

export const LlmResponseSchema = z.object({
  title: z.string().min(1),
  type: z.enum(["movie", "tv", "anime"]),
  year: z.number().int().min(1900).max(2030),
  rationale: z.string().min(1),
});

export type LlmResponse = z.infer<typeof LlmResponseSchema>;
