import { describe, expect, it } from 'vitest'
import { checkRateLimit } from '../src/server/rate-limit'

describe('checkRateLimit', () => {
  it('allows up to the configured limit and then blocks', () => {
    const key = 'test:' + crypto.randomUUID()
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true)
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true)
    const blocked = checkRateLimit(key, 2, 60_000)
    expect(blocked.allowed).toBe(false)
    expect(blocked.remaining).toBe(0)
  })

  it('uses independent buckets for separate keys', () => {
    const suffix = crypto.randomUUID()
    expect(checkRateLimit('a:' + suffix, 1, 60_000).allowed).toBe(true)
    expect(checkRateLimit('b:' + suffix, 1, 60_000).allowed).toBe(true)
  })
})
