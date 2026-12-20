import { z } from "zod";

export const FeedbackInputSchema = z.object({
  sessionId: z.string().uuid(),
  value: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
});

export type FeedbackInput = z.infer<typeof FeedbackInputSchema>;

export const WatchlistInputSchema = z.object({
  sessionId: z.string().uuid(),
  inWatchlist: z.boolean(),
});

export type WatchlistInput = z.infer<typeof WatchlistInputSchema>;
