import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkRateLimit } from '../src/server/rate-limit'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('checkRateLimit', () => {
  it('allows up to the configured limit and then blocks', async () => {
    vi.stubEnv('NODE_ENV', 'test')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
    const key = 'test:' + crypto.randomUUID()
    expect((await checkRateLimit(key, 2, 60_000)).allowed).toBe(true)
    expect((await checkRateLimit(key, 2, 60_000)).allowed).toBe(true)
    const blocked = await checkRateLimit(key, 2, 60_000)
    expect(blocked.allowed).toBe(false)
    expect(blocked.remaining).toBe(0)
  })

  it('uses independent local buckets for separate keys', async () => {
    vi.stubEnv('NODE_ENV', 'test')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
    const suffix = crypto.randomUUID()
    expect((await checkRateLimit('a:' + suffix, 1, 60_000)).allowed).toBe(true)
    expect((await checkRateLimit('b:' + suffix, 1, 60_000)).allowed).toBe(true)
  })

  it('fails closed in production when shared Redis is not configured', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
    const result = await checkRateLimit('production:' + crypto.randomUUID(), 5, 60_000)
    expect(result.allowed).toBe(false)
    expect(result.unavailable).toBe(true)
  })

  it('uses an atomic shared Redis counter when configured', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example.com')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'test-token')
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ result: [2, 30_000] }), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const result = await checkRateLimit('redis:' + crypto.randomUUID(), 3, 60_000)
    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(1)
    expect(fetchMock).toHaveBeenCalledOnce()
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(init.method).toBe('POST')
    expect(init.headers).toMatchObject({ Authorization: 'Bearer test-token' })
  })

  it('fails closed when the shared Redis service is unavailable', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example.com')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'test-token')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network unavailable')))

    const result = await checkRateLimit('redis-down:' + crypto.randomUUID(), 3, 60_000)
    expect(result.allowed).toBe(false)
    expect(result.unavailable).toBe(true)
  })
})
