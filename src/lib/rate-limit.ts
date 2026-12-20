const buckets = new Map<string, number[]>();

export interface RateLimitOptions {
  key: string;
  maxRequests: number;
  windowMs: number;
}

export function checkRateLimit({ key, maxRequests, windowMs }: RateLimitOptions): boolean {
  const now = Date.now();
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
