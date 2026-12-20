import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildPrompt } from "./prompt";

describe("buildPrompt", () => {
  it("orders answers by question id instead of object key insertion order", () => {
    const orderedQuestions = [
      { id: "q1", order: 1, label: "Content type" },
      { id: "q2", order: 2, label: "Vibe" },
      { id: "q5", order: 5, label: "Avoid" },
    ];

    const scrambledAnswers = {
      q5: "Horror or jump scares",
      q2: "I want to laugh",
      q1: "Anime",
    };

    const { user, system } = buildPrompt(
      scrambledAnswers,
      orderedQuestions,
      [
        {
          answers: { q5: "Slow burns", q1: "Anime", q2: "Cosy" },
          resultTitle: "Kiki's Delivery Service",
          resultType: "anime",
          rationale: "Warm and calm.",
        },
      ],
      ["Death Note"],
    );

    const contentIdx = user.indexOf("Content type: Anime");
    const vibeIdx = user.indexOf("Vibe: I want to laugh");
    const avoidIdx = user.indexOf("Avoid: Horror or jump scares");
    assert.ok(contentIdx >= 0 && vibeIdx > contentIdx && avoidIdx > vibeIdx);

    assert.ok(system.includes("Do NOT recommend any of these titles:\n- Death Note"));
    assert.ok(system.includes("  Content type: Anime\n  Vibe: Cosy\n  Avoid: Slow burns"));
  });

  it("labels optional free-text mood notes explicitly", () => {
    const { user } = buildPrompt(
      { q1: "A movie (live-action)", note: "like Severance meets Arrival" },
      [{ id: "q1", order: 1, label: "Content type" }],
    );

    assert.ok(user.includes("Mood note: like Severance meets Arrival"));
  });
});
