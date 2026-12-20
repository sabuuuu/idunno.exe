import { extractAnswerTokens } from "~/lib/db/queries/similar-picks";

export interface CandidateMetadata {
  year: string;
  genre: string;
  rating: string;
}

export interface ConstraintCheckResult {
  ok: boolean;
  reason?: string;
}

const MIN_QUALITY_RATING = 5.5;

export function parseReleaseYear(yearText: string): number | null {
  const match = yearText.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? Number(match[1]) : null;
}

export function checkPickConstraints(
  metadata: CandidateMetadata,
  answers: Record<string, string>,
): ConstraintCheckResult {
  const tokens = extractAnswerTokens(answers);
  const year = parseReleaseYear(metadata.year);

  const wantsClassic = tokens.has("A classic (pre-2000s)");
  const wantsModern = tokens.has("Modern (2010s–now)");
  if (year !== null) {
    if (wantsClassic && !wantsModern && year >= 2000) {
      return { ok: false, reason: `Year ${year} is not pre-2000s.` };
    }
    if (wantsModern && !wantsClassic && year < 2010) {
      return { ok: false, reason: `Year ${year} is earlier than 2010.` };
    }
  }

  if (tokens.has("Horror or jump scares")) {
    const genres = metadata.genre.toLowerCase();
    if (genres.includes("horror")) {
      return { ok: false, reason: "Matches avoided genre: Horror." };
    }
  }

  const numericRating = parseFloat(metadata.rating);
  if (!Number.isNaN(numericRating) && numericRating > 0 && numericRating < MIN_QUALITY_RATING) {
    return { ok: false, reason: `Rating ${numericRating} is below quality floor.` };
  }

  return { ok: true };
}
