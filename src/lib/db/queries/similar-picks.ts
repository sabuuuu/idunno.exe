import { and, desc, eq, inArray, isNotNull, or } from "drizzle-orm";
import { db } from "~/lib/db";
import { picks } from "~/lib/db/schema";

export interface SimilarPick {
  answers: Record<string, string>;
  resultTitle: string;
  resultType: string;
  rationale: string;
}

export function extractAnswerTokens(answers: Record<string, string>): Set<string> {
  const tokens = new Set<string>();
  for (const value of Object.values(answers)) {
    for (const part of value.split(",")) {
      const normalized = part.trim();
      if (normalized) {
        tokens.add(normalized);
      }
    }
  }
  return tokens;
}

export async function fetchSimilarPositivePicks(
  answers: Record<string, string>,
  limit = 3,
): Promise<SimilarPick[]> {
  const positivePicks = await db
    .select({
      answers: picks.answers,
      resultTitle: picks.resultTitle,
      resultType: picks.resultType,
      rationale: picks.rationale,
    })
    .from(picks)
    .where(
      and(
        eq(picks.feedback, 1),
        isNotNull(picks.resultTitle),
        isNotNull(picks.rationale),
      ),
    )
    .orderBy(desc(picks.createdAt))
    .limit(200);

  const currentTokens = extractAnswerTokens(answers);

  return positivePicks
    .filter(
      (p): p is SimilarPick =>
        p.resultTitle !== null &&
        p.resultType !== null &&
        p.rationale !== null,
    )
    .map((p) => {
      let overlap = 0;
      for (const token of extractAnswerTokens(p.answers)) {
        if (currentTokens.has(token)) {
          overlap++;
        }
      }
      return { pick: p, overlap };
    })
    .filter(({ overlap }) => overlap > 0)
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, limit)
    .map(({ pick }) => pick);
}

export async function fetchExcludedTitles(
  userId?: string | null,
  limit = 15,
): Promise<string[]> {
  const condition = userId
    ? and(
        isNotNull(picks.resultTitle),
        or(inArray(picks.feedback, [-1, 0]), eq(picks.userId, userId)),
      )
    : and(isNotNull(picks.resultTitle), inArray(picks.feedback, [-1, 0]));

  const rows = await db
    .select({ resultTitle: picks.resultTitle })
    .from(picks)
    .where(condition)
    .orderBy(desc(picks.createdAt))
    .limit(limit * 2);

  const seen = new Set<string>();
  const titles: string[] = [];
  for (const row of rows) {
    const title = row.resultTitle?.trim();
    if (!title) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    titles.push(title);
    if (titles.length >= limit) break;
  }

  return titles;
}
