/**
 * Small in-memory sliding-window rate limiter.
 *
 * Good enough to stop accidental spamming and protect the free Gemini quota on
 * a single server. Limits are per server instance and reset on restart; on a
 * multi-instance host (e.g. Cloudflare Workers) each instance counts
 * separately. For stricter limits, use a shared store such as Workers KV.
 */
export function createRateLimiter({ limit, windowMs, maxKeys = 10_000 }: { limit: number; windowMs: number; maxKeys?: number }) {
  const hits = new Map<string, number[]>();

  return function check(key: string, now: number): { allowed: boolean; retryAfterSeconds: number } {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);

    if (recent.length >= limit) {
      hits.set(key, recent);
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000)) };
    }

    recent.push(now);
    hits.delete(key); // re-insert so the Map stays ordered by last use
    hits.set(key, recent);
    // Bound memory: drop the least recently used keys.
    while (hits.size > maxKeys) hits.delete(hits.keys().next().value!);
    return { allowed: true, retryAfterSeconds: 0 };
  };
}
