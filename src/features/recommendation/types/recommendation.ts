import { z } from "zod";

export const RecommendInputSchema = z.object({
  answers: z.record(z.string(), z.string().max(500)),
  excludeTitles: z.array(z.string()).max(20).optional(),
});

export type RecommendInput = z.infer<typeof RecommendInputSchema>;

export const RerollInputSchema = z.object({
  sessionId: z.string().uuid(),
});

export interface RecommendResult {
  sessionId: string;
  imdbId?: string;
  malId?: number;
  title: string;
  type: "movie" | "tv" | "anime";
  rationale: string;
}

export interface MediaResult {
  title: string;
  year: string;
  poster: string;
  plot: string;
  genre: string;
  rating: string;
  runtime?: string | null;
  type: "movie" | "tv" | "anime";
  rationale: string;
  convincePitch?: string | null;
  imdbId?: string | null;
  malId?: number | null;
  inWatchlist?: boolean;
  feedback?: number | null;
}
