import { createServerFn } from "@tanstack/react-start";
import { and, eq, isNull, or } from "drizzle-orm";
import { db } from "~/lib/db";
import { picks } from "~/lib/db/schema";
import {
  FeedbackInputSchema,
  WatchlistInputSchema,
} from "~/features/feedback/types/feedback";
import { getSessionUserServerFn } from "~/server/auth";

export const submitFeedback = createServerFn({ method: "POST" })
  .validator((data: unknown) => FeedbackInputSchema.parse(data))
  .handler(async ({ data }) => {
    const user = await getSessionUserServerFn();
    if (!user) {
      throw new Error("Please log in to submit feedback.");
    }

    const result = await db
      .update(picks)
      .set({
        feedback: data.value,
        userId: user.id,
      })
      .where(
        and(
          eq(picks.id, data.sessionId),
          or(eq(picks.userId, user.id), isNull(picks.userId)),
        ),
      )
      .returning({ id: picks.id });

    if (result.length === 0) {
      throw new Error("Could not save feedback — session not found or not owned by you.");
    }

    return { ok: true };
  });

export const toggleWatchlist = createServerFn({ method: "POST" })
  .validator((data: unknown) => WatchlistInputSchema.parse(data))
  .handler(async ({ data }) => {
    const user = await getSessionUserServerFn();
    if (!user) {
      throw new Error("Please log in to update your watchlist.");
    }

    const result = await db
      .update(picks)
      .set({
        inWatchlist: data.inWatchlist,
        userId: user.id,
      })
      .where(
        and(
          eq(picks.id, data.sessionId),
          or(eq(picks.userId, user.id), isNull(picks.userId)),
        ),
      )
      .returning({ id: picks.id });

    if (result.length === 0) {
      throw new Error("Could not update watchlist — session not found or not owned by you.");
    }

    return { ok: true };
  });
