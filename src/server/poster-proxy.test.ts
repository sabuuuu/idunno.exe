import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isAllowedPosterUrl } from "./poster-proxy";

describe("isAllowedPosterUrl", () => {
  it("allows HTTPS URLs on allowlisted poster CDNs", () => {
    assert.equal(
      isAllowedPosterUrl("https://m.media-amazon.com/images/M/example.jpg"),
      true,
    );
    assert.equal(
      isAllowedPosterUrl("https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx1.jpg"),
      true,
    );
    assert.equal(
      isAllowedPosterUrl("https://cdn.myanimelist.net/images/anime/1/1.jpg"),
      true,
    );
  });

  it("rejects non-HTTPS, unlisted hosts, and malformed URLs", () => {
    assert.equal(isAllowedPosterUrl("http://m.media-amazon.com/example.jpg"), false);
    assert.equal(isAllowedPosterUrl("https://evil.example.com/poster.jpg"), false);
    assert.equal(isAllowedPosterUrl("https://127.0.0.1/internal"), false);
    assert.equal(isAllowedPosterUrl("not a url"), false);
  });
});
