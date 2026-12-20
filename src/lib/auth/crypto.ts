import crypto from "node:crypto";
import { z } from "zod";

const UUID_SCHEMA = z.string().uuid();

function deriveScryptKey(password: string, salt: string, keyLength: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keyLength, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await deriveScryptKey(password, salt, 64);
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (storedHash.includes(":")) {
    const [salt, keyHex] = storedHash.split(":");
    if (!salt || !keyHex) {
      return { valid: false, needsRehash: false };
    }
    const storedBuffer = Buffer.from(keyHex, "hex");
    const derived = await deriveScryptKey(password, salt, storedBuffer.length);
    if (derived.length !== storedBuffer.length) {
      return { valid: false, needsRehash: false };
    }
    return { valid: crypto.timingSafeEqual(derived, storedBuffer), needsRehash: false };
  }

  // Legacy unsalted SHA-256 verification; caller re-hashes with scrypt on match.
  const legacyHash = crypto.createHash("sha256").update(password).digest("hex");
  const legacyBuffer = Buffer.from(legacyHash, "hex");
  const storedBuffer = Buffer.from(storedHash, "hex");
  if (legacyBuffer.length !== storedBuffer.length) {
    return { valid: false, needsRehash: false };
  }
  return { valid: crypto.timingSafeEqual(legacyBuffer, storedBuffer), needsRehash: true };
}

export function signSessionToken(userId: string, secret: string): string {
  const signature = crypto
    .createHmac("sha256", secret)
    .update(userId)
    .digest("base64url");
  return `${userId}.${signature}`;
}

export function verifySessionToken(token: string, secret: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [userId, signature] = parts;
  if (!userId || !signature) return null;
  if (!UUID_SCHEMA.safeParse(userId).success) return null;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(userId)
    .digest("base64url");
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  return userId;
}
