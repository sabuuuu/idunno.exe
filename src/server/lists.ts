import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "~/lib/db";
import { picks } from "~/lib/db/schema";
import { eq, and, inArray, isNull } from "drizzle-orm";
import { getSessionUserServerFn } from "./auth";

const FolderTypeSchema = z.enum(["faves", "watchlist", "history"]);
const ClaimGuestPicksSchema = z.object({
  sessionIds: z.array(z.string().uuid()).min(1).max(50),
});

export const getFolderItemsServerFn = createServerFn({ method: "GET" })
  .validator((type: unknown) => FolderTypeSchema.parse(type))
  .handler(async ({ data: type }) => {
    const user = await getSessionUserServerFn();
    if (!user) return [];

    let conditions;
    if (type === "faves") {
      conditions = and(eq(picks.userId, user.id), eq(picks.feedback, 1));
    } else if (type === "watchlist") {
      conditions = and(eq(picks.userId, user.id), eq(picks.inWatchlist, true));
    } else {
      conditions = eq(picks.userId, user.id);
    }

    const items = await db.query.picks.findMany({
      where: conditions,
      orderBy: (picks, { desc }) => [desc(picks.createdAt)],
    });

    return items.map((p) => ({
      id: p.id,
      title: p.resultTitle || "Unknown Movie.exe",
      resultImdbId: p.resultImdbId,
      resultMalId: p.resultMalId,
      resultType: p.resultType,
    }));
  });

export const claimGuestPicksServerFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => ClaimGuestPicksSchema.parse(data))
  .handler(async ({ data }) => {
    const user = await getSessionUserServerFn();
    if (!user) {
      throw new Error("Please log in to import guest picks.");
    }

    const claimed = await db
      .update(picks)
      .set({ userId: user.id })
      .where(and(inArray(picks.id, data.sessionIds), isNull(picks.userId)))
      .returning({ id: picks.id });

    return { claimedCount: claimed.length };
  });
