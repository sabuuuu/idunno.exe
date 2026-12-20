import { createServerFn } from "@tanstack/react-start";
import { getPicksAnalytics } from "~/lib/analytics/picks-analytics";
import { getSessionUserServerFn } from "./auth";

export const getAnalyticsServerFn = createServerFn({ method: "GET" }).handler(
  async () => {
    const user = await getSessionUserServerFn();
    if (!user) {
      throw new Error("Please log in to view analytics.");
    }

    return getPicksAnalytics();
  },
);
