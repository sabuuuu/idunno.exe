import { jikanFetch } from "./client";
import {
  fetchAniListByMalId,
  searchAniListCandidates,
} from "~/lib/anilist/queries";
import type {
  JikanAnime,
  JikanAnimeResponse,
  JikanAnimeSearchResponse,
} from "~/types/jikan";

export class AnimeNotFoundError extends Error {
  constructor(title: string) {
    super(`Anime not found for "${title}"`);
    this.name = "AnimeNotFoundError";
  }
}

function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/\(\d{4}\)$/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export async function fetchAnimeById(malId: number): Promise<JikanAnime> {
  try {
    return await fetchAniListByMalId(malId);
  } catch {
    const response = await jikanFetch<JikanAnimeResponse>(`/anime/${malId}`);
    return response.data;
  }
}

export function pickBestAnimeMatch(
  candidates: JikanAnime[],
  title: string,
  year?: number,
): JikanAnime {
  if (candidates.length === 0) {
    throw new AnimeNotFoundError(title);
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

      if (score === 0) {
        return { candidate, score: 0 };
      }

      if (year && candidate.year) {
        const diff = Math.abs(candidate.year - year);
        if (diff === 0) score += 6;
        else if (diff === 1) score += 3;
        else if (diff >= 5) score -= 2;
      }

      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best || best.score === 0) {
    throw new AnimeNotFoundError(title);
  }

  return best.candidate;
}

// Prefer AniList GraphQL (fast, reliable) and fall back to Jikan v4 with a strict timeout.
export async function searchAnimeByTitle(
  title: string,
  year?: number,
): Promise<JikanAnime> {
  let aniListError: unknown;
  try {
    const candidates = await searchAniListCandidates(title);
    if (candidates.length > 0) {
      return pickBestAnimeMatch(candidates, title, year);
    }
  } catch (err) {
    aniListError = err;
  }

  try {
    const query = new URLSearchParams({ q: title, limit: "5", sfw: "true" });
    const response = await jikanFetch<JikanAnimeSearchResponse>(`/anime?${query}`);
    return pickBestAnimeMatch(response.data ?? [], title, year);
  } catch (jikanError) {
    if (jikanError instanceof AnimeNotFoundError && !aniListError) {
      throw jikanError;
    }
    throw new Error("Anime metadata service is temporarily unavailable. Please try again.", {
      cause: jikanError,
    });
  }
}
