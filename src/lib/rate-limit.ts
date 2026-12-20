const buckets = new Map<string, number[]>();

export interface RateLimitOptions {
  key: string;
  maxRequests: number;
  windowMs: number;
  now?: number;
}

export function checkInMemoryRateLimit({
  key,
  maxRequests,
  windowMs,
  now = Date.now(),
}: RateLimitOptions): boolean {
  const windowStart = now - windowMs;
  const recent = (buckets.get(key) ?? []).filter((timestamp) => timestamp > windowStart);

  if (recent.length >= maxRequests) {
    buckets.set(key, recent);
    return false;
  }

  recent.push(now);
  buckets.set(key, recent);

  if (buckets.size > 500) {
    for (const [bucketKey, timestamps] of buckets.entries()) {
      const active = timestamps.filter((timestamp) => timestamp > windowStart);
      if (active.length === 0) {
        buckets.delete(bucketKey);
      } else {
        buckets.set(bucketKey, active);
      }
    }
  }

  return true;
}

async function checkUpstashRateLimit(
  url: string,
  token: string,
  { key, maxRequests, windowMs }: RateLimitOptions,
): Promise<boolean> {
  const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));
  const redisKey = `ratelimit:${key}`;
  const response = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", redisKey],
      ["EXPIRE", redisKey, windowSeconds, "NX"],
    ]),
  });

  if (!response.ok) {
    throw new Error(`Upstash rate limit request failed: ${response.status}`);
  }

  const results = (await response.json()) as Array<{ result?: number }>;
  const count = Number(results[0]?.result ?? 0);
  return count <= maxRequests;
}

// Uses Upstash Redis REST when configured, otherwise falls back to per-instance memory.
export async function checkRateLimit(options: RateLimitOptions): Promise<boolean> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    try {
      return await checkUpstashRateLimit(url, token, options);
    } catch {
      return checkInMemoryRateLimit(options);
    }
  }

  return checkInMemoryRateLimit(options);
}
