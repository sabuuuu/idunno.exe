import { createServerFn } from "@tanstack/react-start";
import { setCookie, getCookie, deleteCookie } from "@tanstack/react-start/server";
import { z } from "zod";
import { db } from "~/lib/db";
import { users } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import crypto from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(crypto.scrypt);
const SESSION_COOKIE_NAME = "auth_session";
const UUID_SCHEMA = z.string().uuid();

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (storedHash.includes(":")) {
    const [salt, keyHex] = storedHash.split(":");
    if (!salt || !keyHex) {
      return { valid: false, needsRehash: false };
    }
    const storedBuffer = Buffer.from(keyHex, "hex");
    const derived = (await scryptAsync(password, salt, storedBuffer.length)) as Buffer;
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

function getSessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET;
  return secret && secret.length > 0 ? secret : null;
}

function signSessionToken(userId: string, secret: string): string {
  const signature = crypto
    .createHmac("sha256", secret)
    .update(userId)
    .digest("base64url");
  return `${userId}.${signature}`;
}

function verifySessionToken(token: string, secret: string): string | null {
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

export const loginServerFn = createServerFn({ method: "POST" })
  .validator((data: { username: string; password: string }) =>
    z.object({ username: z.string().trim().min(1), password: z.string().min(1) }).parse(data),
  )
  .handler(async ({ data }) => {
    const secret = getSessionSecret();
    if (!secret) {
      throw new Error("SESSION_SECRET environment variable is not configured.");
    }

    const { username, password } = data;

    let user = await db.query.users.findFirst({
      where: eq(users.username, username),
    });

    let isNewUser = false;

    if (user) {
      const { valid, needsRehash } = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        throw new Error("Invalid password.");
      }
      if (needsRehash) {
        const upgradedHash = await hashPassword(password);
        await db
          .update(users)
          .set({ passwordHash: upgradedHash })
          .where(eq(users.id, user.id));
      }
    } else {
      const passwordHash = await hashPassword(password);
      const [newUser] = await db
        .insert(users)
        .values({
          username,
          passwordHash,
        })
        .returning();
      user = newUser;
      isNewUser = true;
    }

    setCookie(SESSION_COOKIE_NAME, signSessionToken(user.id, secret), {
      maxAge: 60 * 60 * 24 * 30,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });

    return { success: true, userId: user.id, isNewUser };
  });

export const logoutServerFn = createServerFn({ method: "POST" })
  .handler(async () => {
    deleteCookie(SESSION_COOKIE_NAME, { path: "/" });
    return { success: true };
  });

export const getSessionUserServerFn = createServerFn({ method: "GET" })
  .handler(async () => {
    const token = getCookie(SESSION_COOKIE_NAME);
    const secret = getSessionSecret();
    if (!token || !secret) return null;

    const userId = verifySessionToken(token, secret);
    if (!userId) return null;

    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
    });

    if (!user) return null;

    return {
      id: user.id,
      username: user.username,
    };
  });
