import { createServerFn } from "@tanstack/react-start";
import { db } from "~/lib/db";
import { questions } from "~/lib/db/schema";

// Called from the root loader to verify the DB connection is reachable.
export const healthCheck = createServerFn({ method: "GET" }).handler(
  async () => {
    await db.select().from(questions).limit(1);
    return { ok: true } as const;
  },
);
