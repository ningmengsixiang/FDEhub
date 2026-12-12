import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getPayloadClient, checkRateLimit } = vi.hoisted(() => ({
  getPayloadClient: vi.fn(),
  checkRateLimit: vi.fn(),
}))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))
vi.mock('@/server/rate-limit', () => ({ checkRateLimit }))

import { POST } from '../src/app/api/v1/auth/verify-email/route'

const makeRequest = (body: unknown, headers: HeadersInit = {}) => new NextRequest(
  'http://localhost/api/v1/auth/verify-email',
  {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost',
      ...Object.fromEntries(new Headers(headers).entries()),
    },
    body: JSON.stringify(body),
  },
)

describe('POST member email verification', () => {
  beforeEach(() => {
    getPayloadClient.mockReset()
    checkRateLimit.mockReset()
    checkRateLimit.mockResolvedValue({ allowed: true, remaining: 9, resetAt: Date.now() + 60_000 })
  })

  afterEach(() => vi.unstubAllEnvs())

  it('rejects cross-site requests before rate limiting or token validation', async () => {
    const response = await POST(makeRequest(
      { token: 'a'.repeat(48) },
      { origin: 'https://attacker.example', 'sec-fetch-site': 'cross-site' },
    ))

    expect(response.status).toBe(403)
    expect(checkRateLimit).not.toHaveBeenCalled()
    expect(getPayloadClient).not.toHaveBeenCalled()
  })

  it('verifies the one-time email token through Payload', async () => {
    const verifyEmail = vi.fn().mockResolvedValue(true)
    getPayloadClient.mockResolvedValue({ verifyEmail })
    const token = 'a'.repeat(48)

    const response = await POST(makeRequest({ token }))

    expect(response.status).toBe(200)
    expect(verifyEmail).toHaveBeenCalledWith({ collection: 'members', token })
    expect(await response.json()).toMatchObject({ data: { verified: true } })
  })

  it('rejects malformed verification tokens without contacting Payload', async () => {
    const response = await POST(makeRequest({ token: 'short' }))
    expect(response.status).toBe(422)
    expect(getPayloadClient).not.toHaveBeenCalled()
  })

  it('returns a generic invalid-or-expired response for unusable tokens', async () => {
    getPayloadClient.mockResolvedValue({
      verifyEmail: vi.fn().mockRejectedValue(new Error('private token detail')),
    })
    const response = await POST(makeRequest({ token: 'b'.repeat(48) }))
    const body = await response.text()

    expect(response.status).toBe(400)
    expect(body).toContain('invalid or expired')
    expect(body).not.toContain('private token detail')
  })

  it('fails closed when the shared rate limiter is unavailable', async () => {
    checkRateLimit.mockResolvedValue({ allowed: false, remaining: 0, resetAt: Date.now(), unavailable: true })
    const response = await POST(makeRequest({ token: 'c'.repeat(48) }))

    expect(response.status).toBe(503)
    expect(getPayloadClient).not.toHaveBeenCalled()
  })
})
