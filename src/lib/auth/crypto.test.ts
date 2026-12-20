import crypto from "node:crypto";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "./crypto";

describe("auth crypto", () => {
  it("hashes and verifies passwords with scrypt without needing rehash", async () => {
    const hash = await hashPassword("correct horse battery staple");
    assert.ok(hash.includes(":"));

    const ok = await verifyPassword("correct horse battery staple", hash);
    assert.deepEqual(ok, { valid: true, needsRehash: false });

    const wrong = await verifyPassword("wrong password", hash);
    assert.deepEqual(wrong, { valid: false, needsRehash: false });
  });

  it("verifies legacy SHA-256 hashes and flags rehash", async () => {
    const legacy = crypto.createHash("sha256").update("legacy-pass").digest("hex");

    const ok = await verifyPassword("legacy-pass", legacy);
    assert.deepEqual(ok, { valid: true, needsRehash: true });

    const wrong = await verifyPassword("nope", legacy);
    assert.deepEqual(wrong, { valid: false, needsRehash: true });
  });

  it("signs and verifies valid UUID session tokens", () => {
    const secret = "test-secret-key";
    const userId = "123e4567-e89b-12d3-a456-426614174000";
    const token = signSessionToken(userId, secret);

    assert.equal(verifySessionToken(token, secret), userId);
    assert.equal(verifySessionToken(token, "wrong-secret"), null);
    assert.equal(verifySessionToken(`${token}x`, secret), null);
    assert.equal(verifySessionToken("not-a-uuid.signature", secret), null);
    assert.equal(verifySessionToken("malformed", secret), null);
  });
});
