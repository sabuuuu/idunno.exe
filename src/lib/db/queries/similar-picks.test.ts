import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { extractAnswerTokens } from "./similar-picks";

describe("extractAnswerTokens", () => {
  it("splits comma-separated multi-select values and trims whitespace", () => {
    const tokens = extractAnswerTokens({
      q1: "Anime",
      q2: "I want to laugh,  I want something cosy and calm , ",
    });

    assert.deepEqual(
      [...tokens].sort(),
      ["Anime", "I want something cosy and calm", "I want to laugh"],
    );
  });
});
