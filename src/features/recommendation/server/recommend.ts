import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { eq } from "drizzle-orm";
import { getSessionUserServerFn } from "~/server/auth";
import { db } from "~/lib/db";
import { picks } from "~/lib/db/schema";
import { getRecommendation } from "~/lib/llm/recommend";
import { OmdbNotFoundError } from "~/lib/omdb/client";
import { searchOmdbTitle } from "~/lib/omdb/queries";
import { AnimeNotFoundError, searchAnimeByTitle } from "~/lib/jikan/queries";
import { checkPickConstraints } from "~/lib/llm/constraints";
import { checkRateLimit } from "~/lib/rate-limit";
import {
  RecommendInputSchema,
  RerollInputSchema,
  type RecommendResult,
} from "~/features/recommendation/types/recommendation";

const MAX_VERIFICATION_ATTEMPTS = 3;

interface VerifiedPickCandidate {
  title: string;
  type: "movie" | "tv" | "anime";
  rationale: string;
  imdbId?: string;
  malId?: number;
  year: string;
  poster: string;
  plot: string;
  genre: string;
  rating: string;
}

async function enforceRecommendRateLimit() {
  const ip =
    getRequestIP({ xForwardedFor: true }) ??
    getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";

  const allowed = await checkRateLimit({
    key: `recommend:${ip}`,
    maxRequests: 5,
    windowMs: 60_000,
  });
  if (!allowed) {
    throw new Error("Too many requests. Please wait a minute and try again.");
  }
}

async function generateAndPersistPick(
  answers: Record<string, string>,
  initialExclusions: string[] = [],
): Promise<RecommendResult> {
  const user = await getSessionUserServerFn();
  const excluded = [...initialExclusions];
  let bestCandidate: VerifiedPickCandidate | null = null;

  for (let attempt = 0; attempt < MAX_VERIFICATION_ATTEMPTS; attempt++) {
    let llmResult;
    try {
      llmResult = await getRecommendation(answers, {
        userId: user?.id ?? null,
        excludeTitles: excluded,
      });
    } catch {
      throw new Error("Could not generate a recommendation. Please try again.");
    }

    let candidate: VerifiedPickCandidate | null = null;

    if (llmResult.type === "anime") {
      try {
        const anime = await searchAnimeByTitle(llmResult.title, llmResult.year);
        candidate = {
          title: anime.title_english ?? anime.title,
          type: "anime",
          rationale: llmResult.rationale,
          malId: anime.mal_id,
          year: anime.year ? String(anime.year) : "N/A",
          poster: anime.images.jpg.large_image_url,
          plot: anime.synopsis ?? "No synopsis available.",
          genre: anime.genres.map((g) => g.name).join(", "),
          rating: anime.score ? String(anime.score) : "N/A",
        };
      } catch (err) {
        if (err instanceof AnimeNotFoundError) {
          excluded.push(llmResult.title);
        } else {
          throw err instanceof Error
            ? err
            : new Error("Anime metadata service is temporarily unavailable. Please try again.");
        }
      }
    } else {
      try {
        const omdb = await searchOmdbTitle(llmResult.title, llmResult.type, llmResult.year);
        candidate = {
          title: omdb.Title,
          type: llmResult.type,
          rationale: llmResult.rationale,
          imdbId: omdb.imdbID,
          year: omdb.Year,
          poster: omdb.Poster !== "N/A" ? omdb.Poster : "",
          plot: omdb.Plot,
          genre: omdb.Genre,
          rating: omdb.imdbRating,
        };
      } catch (err) {
        if (err instanceof OmdbNotFoundError) {
          excluded.push(llmResult.title);
        } else {
          throw err instanceof Error
            ? err
            : new Error("Movie/TV metadata service is temporarily unavailable. Please try again.");
        }
      }
    }

    if (!candidate) continue;

    bestCandidate = candidate;
    const constraint = checkPickConstraints(candidate, answers);
    if (constraint.ok) {
      break;
    }

    excluded.push(candidate.title);
  }

  if (!bestCandidate) {
    throw new Error("Could not verify a matching title. Please try again.");
  }

  const [pick] = await db
    .insert(picks)
    .values({
      userId: user?.id ?? null,
      answers,
      resultImdbId: bestCandidate.imdbId ?? null,
      resultMalId: bestCandidate.malId ?? null,
      resultTitle: bestCandidate.title,
      resultType: bestCandidate.type,
      resultYear: bestCandidate.year,
      resultPoster: bestCandidate.poster,
      resultPlot: bestCandidate.plot,
      resultGenre: bestCandidate.genre,
      resultRating: bestCandidate.rating,
      rationale: bestCandidate.rationale,
    })
    .returning({ id: picks.id });

  if (!pick) {
    throw new Error("Failed to save recommendation. Please try again.");
  }

  return {
    sessionId: pick.id,
    imdbId: bestCandidate.imdbId,
    malId: bestCandidate.malId,
    title: bestCandidate.title,
    type: bestCandidate.type,
    rationale: bestCandidate.rationale,
  };
}

export const recommend = createServerFn({ method: "POST" })
  .validator((data: unknown) => RecommendInputSchema.parse(data))
  .handler(async ({ data }): Promise<RecommendResult> => {
    await enforceRecommendRateLimit();
    return generateAndPersistPick(data.answers, data.excludeTitles);
  });

export const rerollPick = createServerFn({ method: "POST" })
  .validator((data: unknown) => RerollInputSchema.parse(data))
  .handler(async ({ data }): Promise<RecommendResult> => {
    await enforceRecommendRateLimit();
    const [existing] = await db
      .select({ answers: picks.answers, resultTitle: picks.resultTitle })
      .from(picks)
      .where(eq(picks.id, data.sessionId))
      .limit(1);

    if (!existing) {
      throw new Error("Previous recommendation not found.");
    }

    const exclusions = existing.resultTitle ? [existing.resultTitle] : [];
    return generateAndPersistPick(existing.answers, exclusions);
  });
