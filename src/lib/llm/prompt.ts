import type { SimilarPick } from "~/lib/db/queries/similar-picks";

export interface OrderedQuestion {
  id: string;
  order: number;
  label: string;
}

// Map answers by questionId ordered by DB question order because Postgres jsonb does not preserve key order.
function formatOrderedAnswers(
  answers: Record<string, string>,
  orderedQuestions: OrderedQuestion[],
  indent = "",
): string {
  if (orderedQuestions.length === 0) {
    return Object.entries(answers)
      .map(([, value], i) => `${indent}Q${i + 1}: ${value}`)
      .join("\n");
  }

  const lines: string[] = [];
  const handled = new Set<string>();

  for (const q of orderedQuestions) {
    const value = answers[q.id];
    if (value) {
      lines.push(`${indent}${q.label}: ${value}`);
      handled.add(q.id);
    }
  }

  for (const [id, value] of Object.entries(answers)) {
    if (!handled.has(id) && value) {
      const label = id === "note" ? "Mood note" : "Extra preference";
      lines.push(`${indent}${label}: ${value}`);
    }
  }

  return lines.join("\n");
}

function buildExamplesBlock(
  examples: SimilarPick[],
  orderedQuestions: OrderedQuestion[],
): string {
  if (examples.length === 0) return "";

  const lines = examples
    .map((ex) => {
      const answerLines = formatOrderedAnswers(ex.answers, orderedQuestions, "  ");
      const typeLabel = ex.resultType ?? "unknown";
      return `Answers:\n${answerLines}\nRecommendation: ${ex.resultTitle} (${typeLabel})\nRationale: ${ex.rationale}`;
    })
    .join("\n\n");

  return `\n\nExamples of past recommendations that users liked:\n\n${lines}`;
}

function buildExclusionBlock(excludedTitles: string[]): string {
  if (excludedTitles.length === 0) return "";
  const list = excludedTitles.map((title) => `- ${title}`).join("\n");
  return `\n\nDo NOT recommend any of these titles:\n${list}`;
}

export function buildPrompt(
  answers: Record<string, string>,
  orderedQuestions: OrderedQuestion[] = [],
  examples: SimilarPick[] = [],
  excludedTitles: string[] = [],
): { system: string; user: string } {
  const answerLines = formatOrderedAnswers(answers, orderedQuestions);
  const examplesBlock = buildExamplesBlock(examples, orderedQuestions);
  const exclusionBlock = buildExclusionBlock(excludedTitles);

  const system = `You are a film oracle. Return a single recommendation matching the JSON schema.

CRITICAL — respect the "Content type" answer exactly:
- "A movie (live-action)"                       -> type must be "movie"
- "A TV series (live-action)"                   -> type must be "tv"
- "Anime"                                       -> type must be "anime"
- "Animation (western / Pixar / Studio Ghibli)" -> type must be "movie" or "tv", and must be animated (not Japanese TV anime unless asked)
- "A documentary"                               -> type must be "movie" or "tv", and must be a documentary

Rules:
- Recommend exactly one real, well-known or critically acclaimed title that can be verified on OMDB (movie/tv) or MyAnimeList (anime).
- Provide the exact official English title and its original release year.
- Prioritize "Content type" and "Avoid" constraints strictly. If time/era constraints slightly conflict with each other, satisfy "Content type" and "Avoid" first.
- The rationale must be 2 sentences max and reference at least one specific detail from the user's answers.${examplesBlock}${exclusionBlock}`;

  const user = `Here are my preferences:\n${answerLines}\n\nPick the single best match.`;

  return { system, user };
}
