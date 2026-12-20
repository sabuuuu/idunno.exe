import type { JikanAnime } from "~/types/jikan";

const ANILIST_API_URL = "https://graphql.anilist.co";
const REQUEST_TIMEOUT_MS = 5000;

interface AniListMedia {
  id: number;
  idMal: number | null;
  title: {
    romaji: string;
    english: string | null;
  };
  seasonYear: number | null;
  startDate: {
    year: number | null;
  } | null;
  coverImage: {
    extraLarge: string | null;
    large: string | null;
  } | null;
  description: string | null;
  genres: string[];
  averageScore: number | null;
  episodes: number | null;
  duration: number | null;
}

interface AniListSearchResponse {
  data?: {
    Page?: {
      media?: AniListMedia[];
    };
  };
  errors?: Array<{ message: string }>;
}

interface AniListByIdResponse {
  data?: {
    Media?: AniListMedia | null;
  };
  errors?: Array<{ message: string }>;
}

function cleanDescription(text: string | null): string | null {
  if (!text) return null;
  return text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toJikanShape(media: AniListMedia): JikanAnime {
  const imageUrl = media.coverImage?.extraLarge ?? media.coverImage?.large ?? "";
  return {
    mal_id: media.idMal ?? media.id,
    title: media.title.romaji,
    title_english: media.title.english,
    images: {
      jpg: {
        image_url: media.coverImage?.large ?? imageUrl,
        large_image_url: imageUrl,
      },
    },
    synopsis: cleanDescription(media.description),
    year: media.seasonYear ?? media.startDate?.year ?? null,
    genres: (media.genres ?? []).map((name) => ({ name })),
    score: media.averageScore !== null ? Number((media.averageScore / 10).toFixed(1)) : null,
    episodes: media.episodes ?? null,
    duration: media.duration ? `${media.duration} min` : null,
  };
}

async function anilistFetch<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const response = await fetch(ANILIST_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`AniList request failed: ${response.status}`);
  }

  return (await response.json()) as T;
}

const SEARCH_QUERY = `query ($search: String) {
  Page(page: 1, perPage: 5) {
    media(search: $search, type: ANIME, isAdult: false) {
      id
      idMal
      title { romaji english }
      seasonYear
      startDate { year }
      coverImage { extraLarge large }
      description(asHtml: false)
      genres
      averageScore
      episodes
      duration
    }
  }
}`;

const BY_MAL_ID_QUERY = `query ($idMal: Int) {
  Media(idMal: $idMal, type: ANIME) {
    id
    idMal
    title { romaji english }
    seasonYear
    startDate { year }
    coverImage { extraLarge large }
    description(asHtml: false)
    genres
    averageScore
    episodes
    duration
  }
}`;

export async function searchAniListCandidates(title: string): Promise<JikanAnime[]> {
  const json = await anilistFetch<AniListSearchResponse>(SEARCH_QUERY, { search: title });
  if (json.errors?.length) {
    throw new Error(`AniList error: ${json.errors[0].message}`);
  }
  return (json.data?.Page?.media ?? []).map(toJikanShape);
}

export async function fetchAniListByMalId(malId: number): Promise<JikanAnime> {
  const json = await anilistFetch<AniListByIdResponse>(BY_MAL_ID_QUERY, { idMal: malId });
  if (json.errors?.length) {
    throw new Error(`AniList error: ${json.errors[0].message}`);
  }
  const media = json.data?.Media;
  if (!media) {
    throw new Error(`AniList: no anime found for MAL ID ${malId}`);
  }
  return toJikanShape(media);
}
