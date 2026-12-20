import { OmdbNotFoundError, omdbFetch } from "./client";
import type { OmdbTitle } from "~/types/omdb";

// Direct lookup by imdbID avoids ambiguous title matches and wrong posters.
export async function fetchOmdbById(imdbId: string): Promise<OmdbTitle> {
  return omdbFetch<OmdbTitle>({ i: imdbId, plot: "short" });
}

export async function searchOmdbTitle(
  title: string,
  type: "movie" | "tv",
  year?: number,
): Promise<OmdbTitle> {
  const omdbType = type === "tv" ? "series" : "movie";
  if (year) {
    try {
      return await omdbFetch<OmdbTitle>({
        t: title,
        type: omdbType,
        y: String(year),
        plot: "short",
      });
    } catch (err) {
      if (!(err instanceof OmdbNotFoundError)) {
        throw err;
      }
    }
  }
  return omdbFetch<OmdbTitle>({ t: title, type: omdbType, plot: "short" });
}
