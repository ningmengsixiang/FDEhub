import { describe, expect, it } from 'vitest'
import {
  createOneTimeToken,
  hashOneTimeToken,
  isValidOneTimeToken,
} from '../src/server/tokens'

describe('subscription one-time tokens', () => {
  it('creates a 256-bit URL-safe hexadecimal token', () => {
    const token = createOneTimeToken()
    expect(token).toMatch(/^[a-f0-9]{64}$/)
    expect(isValidOneTimeToken(token)).toBe(true)
  })

  it('stores only a deterministic SHA-256 hash', () => {
    const token = createOneTimeToken()
    const hash = hashOneTimeToken(token)
    expect(hash).toMatch(/^[a-f0-9]{64}$/)
    expect(hash).not.toBe(token)
    expect(hashOneTimeToken(token)).toBe(hash)
  })

  it('rejects malformed and short tokens', () => {
    expect(isValidOneTimeToken('')).toBe(false)
    expect(isValidOneTimeToken('1234')).toBe(false)
    expect(isValidOneTimeToken('g'.repeat(64))).toBe(false)
  })
})
