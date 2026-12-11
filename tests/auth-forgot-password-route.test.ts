import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getPayloadClient, checkRateLimit } = vi.hoisted(() => ({
  getPayloadClient: vi.fn(),
  checkRateLimit: vi.fn(),
}))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))
vi.mock('@/server/rate-limit', () => ({ checkRateLimit }))

import { POST } from '../src/app/api/v1/auth/forgot-password/route'

const makeRequest = (body: unknown, headers: HeadersInit = {}) => new NextRequest(
  'http://localhost/api/v1/auth/forgot-password',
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

describe('POST member forgot password', () => {
  beforeEach(() => {
    vi.stubEnv('SMTP_HOST', 'smtp.example.test')
    getPayloadClient.mockReset()
    checkRateLimit.mockReset()
    checkRateLimit.mockResolvedValue({ allowed: true, remaining: 4, resetAt: Date.now() + 60_000 })
  })

  afterEach(() => vi.unstubAllEnvs())

  it('rejects cross-site requests before rate limiting or looking up a member', async () => {
    const response = await POST(makeRequest(
      { email: 'member@example.com' },
      { origin: 'https://attacker.example', 'sec-fetch-site': 'cross-site' },
    ))

    expect(response.status).toBe(403)
    expect(checkRateLimit).not.toHaveBeenCalled()
    expect(getPayloadClient).not.toHaveBeenCalled()
  })

  it('requests a reset email using the normalized member email and never returns the token', async () => {
    const forgotPassword = vi.fn().mockResolvedValue('secret-reset-token')
    getPayloadClient.mockResolvedValue({ forgotPassword })

    const response = await POST(makeRequest({ email: '  MEMBER@Example.com ' }))
    const body = await response.text()

    expect(response.status).toBe(202)
    expect(forgotPassword).toHaveBeenCalledWith({
      collection: 'members',
      data: { email: 'member@example.com' },
    })
    expect(body).toContain('如果该邮箱已注册')
    expect(body).not.toContain('secret-reset-token')
  })

  it('returns the same generic response when Payload reports no eligible account', async () => {
    const forgotPassword = vi.fn().mockRejectedValue(new Error('No eligible member'))
    getPayloadClient.mockResolvedValue({ forgotPassword })

    const response = await POST(makeRequest({ email: 'unknown@example.com' }))

    expect(response.status).toBe(202)
    expect(await response.json()).toMatchObject({
      data: { accepted: true, message: expect.stringContaining('如果该邮箱已注册') },
    })
  })

  it('does not reveal that SMTP is unavailable through an account lookup', async () => {
    vi.stubEnv('SMTP_HOST', '')
    const response = await POST(makeRequest({ email: 'member@example.com' }))

    expect(response.status).toBe(503)
    expect(getPayloadClient).not.toHaveBeenCalled()
  })

  it('fails closed when the shared rate limiter is unavailable', async () => {
    checkRateLimit.mockResolvedValue({ allowed: false, remaining: 0, resetAt: Date.now(), unavailable: true })
    const response = await POST(makeRequest({ email: 'member@example.com' }))

    expect(response.status).toBe(503)
    expect(getPayloadClient).not.toHaveBeenCalled()
  })

  it('rejects malformed email addresses', async () => {
    const response = await POST(makeRequest({ email: 'not-an-email' }))
    expect(response.status).toBe(422)
    expect(getPayloadClient).not.toHaveBeenCalled()
  })
})
