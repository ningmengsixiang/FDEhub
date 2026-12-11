type Bucket = { count: number; resetAt: number }

type RateLimitResult = {
  allowed: boolean
  remaining: number
  resetAt: number
  unavailable?: boolean
}

const buckets = new Map<string, Bucket>()

const incrementScript = [
  "local count = redis.call('INCR', KEYS[1])",
  "if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
  "local ttl = redis.call('PTTL', KEYS[1])",
  "return {count, ttl}",
].join("\n")

function checkLocalRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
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
  return { allowed: true, remaining: Math.max(0, limit - current.count), resetAt: current.resetAt }
}

/**
 * Production traffic must use a shared atomic Redis counter (Upstash REST).
 * Local memory is deliberately limited to development and automated tests.
 * Missing or unavailable production Redis fails closed instead of silently
 * weakening limits across horizontally scaled instances.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const redisURL = process.env.UPSTASH_REDIS_REST_URL
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN

  if (!redisURL || !redisToken) {
    if (process.env.NODE_ENV !== 'production') {
      return checkLocalRateLimit(key, limit, windowMs)
    }
    return { allowed: false, remaining: 0, resetAt: Date.now() + 60_000, unavailable: true }
  }

  try {
    const response = await fetch(redisURL.replace(/\/$/, ''), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        'EVAL',
        incrementScript,
        '1',
        `fdehub:rate-limit:${key}`,
        String(windowMs),
      ]),
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    })
    if (!response.ok) throw new Error(`Redis returned HTTP ${response.status}`)
    const payload = await response.json() as { result?: unknown; error?: string }
    if (payload.error || !Array.isArray(payload.result)) throw new Error('Redis returned an invalid rate-limit result')

    const [count, ttl] = payload.result.map(Number)
    if (!Number.isFinite(count) || !Number.isFinite(ttl) || ttl < 0) {
      throw new Error('Redis returned invalid counter metadata')
    }
    const resetAt = Date.now() + ttl
    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      resetAt,
    }
  } catch {
    return { allowed: false, remaining: 0, resetAt: Date.now() + 60_000, unavailable: true }
  }
}
