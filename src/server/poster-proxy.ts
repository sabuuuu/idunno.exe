import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const ALLOWED_POSTER_HOSTS = new Set([
  "m.media-amazon.com",
  "images-na.ssl-images-amazon.com",
  "s4.anilist.co",
  "cdn.myanimelist.net",
]);

const MAX_POSTER_BYTES = 3 * 1024 * 1024;

export function isAllowedPosterUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" && ALLOWED_POSTER_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export const fetchPosterDataUrlServerFn = createServerFn({ method: "GET" })
  .validator((url: unknown) => z.string().url().parse(url))
  .handler(async ({ data: url }) => {
    if (!isAllowedPosterUrl(url)) {
      return null;
    }

    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return null;
    }

    const contentType = response.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
    if (!contentType.startsWith("image/")) {
      return null;
    }

    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_POSTER_BYTES) {
      return null;
    }

    const base64 = Buffer.from(arrayBuffer).toString("base64");
    return `data:${contentType};base64,${base64}`;
  });
