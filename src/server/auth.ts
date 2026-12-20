import { createServerFn } from "@tanstack/react-start";
import { setCookie, getCookie, deleteCookie } from "@tanstack/react-start/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "~/lib/db";
import { users } from "~/lib/db/schema";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "~/lib/auth/crypto";

const SESSION_COOKIE_NAME = "auth_session";

function getSessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET;
  return secret && secret.length > 0 ? secret : null;
}

const LoginInputSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
  mode: z.enum(["signin", "signup"]).default("signin"),
});

export const loginServerFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => LoginInputSchema.parse(data))
  .handler(async ({ data }) => {
    const secret = getSessionSecret();
    if (!secret) {
      throw new Error("SESSION_SECRET environment variable is not configured.");
    }

    const { username, password, mode } = data;

    let user = await db.query.users.findFirst({
      where: eq(users.username, username),
    });

    let isNewUser = false;

    if (mode === "signin") {
      if (!user) {
        throw new Error("No account found with that username.");
      }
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
      if (password.length < 6) {
        throw new Error("Password must be at least 6 characters.");
      }
      if (user) {
        throw new Error("Username is already taken.");
      }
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
