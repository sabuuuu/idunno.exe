import { jikanFetch } from "./client";
import type {
  JikanAnime,
  JikanAnimeResponse,
  JikanAnimeSearchResponse,
} from "~/types/jikan";

function normalizeTitle(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export async function fetchAnimeById(malId: number): Promise<JikanAnime> {
  const response = await jikanFetch<JikanAnimeResponse>(`/anime/${malId}`);
  return response.data;
}

export function pickBestAnimeMatch(
  candidates: JikanAnime[],
  title: string,
  year?: number,
): JikanAnime {
  if (candidates.length === 0) {
    throw new Error(`Jikan: no anime found for "${title}"`);
  }

  const target = normalizeTitle(title);

  const scored = candidates
    .map((candidate) => {
      const titles = [candidate.title, candidate.title_english ?? ""]
        .map(normalizeTitle)
        .filter(Boolean);
      let score = 0;

      if (titles.some((t) => t === target)) score += 10;
      else if (titles.some((t) => t.includes(target) || target.includes(t))) score += 5;

      if (year && candidate.year) {
        const diff = Math.abs(candidate.year - year);
        if (diff === 0) score += 4;
        else if (diff === 1) score += 2;
      }

      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best || best.score === 0) {
    throw new Error(`Jikan: no confident match found for "${title}"`);
  }

  return best.candidate;
}

// Search by title + year instead of trusting an LLM-guessed mal_id.
export async function searchAnimeByTitle(
  title: string,
  year?: number,
): Promise<JikanAnime> {
  const query = new URLSearchParams({ q: title, limit: "5", sfw: "true" });
  const response = await jikanFetch<JikanAnimeSearchResponse>(`/anime?${query}`);
  return pickBestAnimeMatch(response.data ?? [], title, year);
}
