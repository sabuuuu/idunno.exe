import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { pickBestAnimeMatch } from "./queries";
import type { JikanAnime } from "~/types/jikan";

function makeAnime(overrides: Partial<JikanAnime>): JikanAnime {
  return {
    mal_id: 1,
    title: "Placeholder",
    title_english: null,
    images: { jpg: { image_url: "", large_image_url: "" } },
    synopsis: null,
    year: null,
    genres: [],
    score: null,
    ...overrides,
  };
}

describe("pickBestAnimeMatch", () => {
  it("prefers exact title and year match even with year suffix", () => {
    const candidates = [
      makeAnime({ mal_id: 10, title: "Hunter x Hunter", title_english: "Hunter x Hunter", year: 1999 }),
      makeAnime({ mal_id: 20, title: "HUNTER×HUNTER (2011)", title_english: "Hunter x Hunter (2011)", year: 2011 }),
      makeAnime({ mal_id: 30, title: "Hunter x Hunter Movie", year: 2013 }),
    ];

    const match = pickBestAnimeMatch(candidates, "Hunter x Hunter", 2011);
    assert.equal(match.mal_id, 20);
  });

  it("matches English title when Japanese title differs", () => {
    const candidates = [
      makeAnime({ mal_id: 99, title: "Shingeki no Kyojin", title_english: "Attack on Titan", year: 2013 }),
    ];

    const match = pickBestAnimeMatch(candidates, "Attack on Titan", 2013);
    assert.equal(match.mal_id, 99);
  });

  it("throws when candidates are empty or unrelated", () => {
    assert.throws(() => pickBestAnimeMatch([], "Spirited Away"));
    assert.throws(() =>
      pickBestAnimeMatch([makeAnime({ mal_id: 5, title: "Totally Different Show" })], "Spirited Away"),
    );
  });
});
