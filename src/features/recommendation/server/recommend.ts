import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { eq } from "drizzle-orm";
import { getSessionUserServerFn } from "~/server/auth";
import { db } from "~/lib/db";
import { picks } from "~/lib/db/schema";
import { getRecommendation } from "~/lib/llm/recommend";
import { searchOmdbTitle } from "~/lib/omdb/queries";
import { searchAnimeByTitle } from "~/lib/jikan/queries";
import { checkRateLimit } from "~/lib/rate-limit";
import {
  RecommendInputSchema,
  RerollInputSchema,
  type RecommendResult,
} from "~/features/recommendation/types/recommendation";

const MAX_VERIFICATION_ATTEMPTS = 2;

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

  let verifiedTitle = "";
  let verifiedType: "movie" | "tv" | "anime" = "movie";
  let verifiedRationale = "";
  let imdbId: string | undefined;
  let malId: number | undefined;
  let verified = false;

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

    if (llmResult.type === "anime") {
      try {
        const anime = await searchAnimeByTitle(llmResult.title, llmResult.year);
        malId = anime.mal_id;
        verifiedTitle = anime.title_english ?? anime.title;
        verifiedType = "anime";
        verifiedRationale = llmResult.rationale;
        verified = true;
        break;
      } catch {
        excluded.push(llmResult.title);
      }
    } else {
      try {
        const omdb = await searchOmdbTitle(llmResult.title, llmResult.type, llmResult.year);
        imdbId = omdb.imdbID;
        verifiedTitle = omdb.Title;
        verifiedType = llmResult.type;
        verifiedRationale = llmResult.rationale;
        verified = true;
        break;
      } catch {
        excluded.push(llmResult.title);
      }
    }
  }

  if (!verified) {
    throw new Error("Could not verify a matching title. Please try again.");
  }

  const [pick] = await db
    .insert(picks)
    .values({
      userId: user?.id ?? null,
      answers,
      resultImdbId: imdbId ?? null,
      resultMalId: malId ?? null,
      resultTitle: verifiedTitle,
      resultType: verifiedType,
      rationale: verifiedRationale,
    })
    .returning({ id: picks.id });

  if (!pick) {
    throw new Error("Failed to save recommendation. Please try again.");
  }

  return {
    sessionId: pick.id,
    imdbId,
    malId,
    title: verifiedTitle,
    type: verifiedType,
    rationale: verifiedRationale,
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
