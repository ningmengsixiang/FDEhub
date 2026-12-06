type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now()
  if (buckets.size > 10000) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey)
    }
    if (buckets.size > 10000) buckets.clear()
  }
  const current = buckets.get(key)
  if (!current || current.resetAt <= now) {
    const next = { count: 1, resetAt: now + windowMs }
    buckets.set(key, next)
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt: next.resetAt }
  }
  if (current.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: current.resetAt }
  }
  current.count += 1
  return {
    allowed: true,
    remaining: Math.max(0, limit - current.count),
    resetAt: current.resetAt,
  }
}

/**
 * This in-memory limiter is only a local/single-process safeguard.
 * Replace it with a shared atomic Redis/managed-store limiter before deploying
 * multiple app instances or exposing public forms to production traffic.
 */
