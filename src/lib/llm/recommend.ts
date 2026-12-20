import { asc, eq } from "drizzle-orm";
import { openai } from "./client";
import { buildPrompt, type OrderedQuestion } from "./prompt";
import { LlmResponseSchema, type LlmResponse } from "~/types/llm";
import { db } from "~/lib/db";
import { questions } from "~/lib/db/schema";
import {
  fetchExcludedTitles,
  fetchSimilarPositivePicks,
} from "~/lib/db/queries/similar-picks";

const MODEL = "gpt-4o";

const DEFAULT_LABELS = [
  "Content type",
  "Vibe",
  "Time available",
  "Era / language",
  "Avoid",
];

const RECOMMENDATION_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "type", "year", "rationale"],
  properties: {
    title: { type: "string" },
    type: { type: "string", enum: ["movie", "tv", "anime"] },
    year: { type: "integer" },
    rationale: { type: "string" },
  },
} as const;

export interface GetRecommendationOptions {
  userId?: string | null;
  excludeTitles?: string[];
}

export async function getRecommendation(
  answers: Record<string, string>,
  options: GetRecommendationOptions = {},
): Promise<LlmResponse> {
  const [questionRows, examples, dbExcluded] = await Promise.all([
    db
      .select({ id: questions.id, order: questions.order, text: questions.text })
      .from(questions)
      .where(eq(questions.active, true))
      .orderBy(asc(questions.order))
      .catch(() => []),
    fetchSimilarPositivePicks(answers).catch(() => []),
    fetchExcludedTitles(options.userId).catch(() => []),
  ]);

  const orderedQuestions: OrderedQuestion[] = questionRows.map((row) => ({
    id: row.id,
    order: row.order,
    label: DEFAULT_LABELS[row.order - 1] ?? row.text,
  }));

  const excludedTitles = Array.from(
    new Set([...(options.excludeTitles ?? []), ...dbExcluded]),
  );

  const { system, user } = buildPrompt(
    answers,
    orderedQuestions,
    examples,
    excludedTitles,
  );

  const response = await openai.chat.completions.create({
    model: MODEL,
    temperature: 0.7,
    max_tokens: 512,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "recommendation",
        strict: true,
        schema: RECOMMENDATION_JSON_SCHEMA,
      },
    },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });

  const raw = response.choices[0]?.message?.content;

  if (!raw) {
    throw new Error("LLM returned an empty response");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.trim());
  } catch {
    throw new Error(`LLM response is not valid JSON: ${raw}`);
  }

  const result = LlmResponseSchema.safeParse(parsed);

  if (!result.success) {
    throw new Error(`LLM response failed schema validation: ${result.error.message}`);
  }

  return result.data;
}
