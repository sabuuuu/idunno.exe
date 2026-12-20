import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkInMemoryRateLimit } from "./rate-limit";

describe("checkInMemoryRateLimit", () => {
  it("allows up to maxRequests inside window and resets after expiry", () => {
    const key = `test-limit-${Date.now()}-${Math.random()}`;
    const baseTime = 1_000_000;

    assert.equal(
      checkInMemoryRateLimit({ key, maxRequests: 2, windowMs: 10_000, now: baseTime }),
      true,
    );
    assert.equal(
      checkInMemoryRateLimit({ key, maxRequests: 2, windowMs: 10_000, now: baseTime + 1_000 }),
      true,
    );
    assert.equal(
      checkInMemoryRateLimit({ key, maxRequests: 2, windowMs: 10_000, now: baseTime + 2_000 }),
      false,
    );
    assert.equal(
      checkInMemoryRateLimit({ key, maxRequests: 2, windowMs: 10_000, now: baseTime + 10_001 }),
      true,
    );
  });
});
