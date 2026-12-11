import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getPayloadClient, checkRateLimit } = vi.hoisted(() => ({
  getPayloadClient: vi.fn(),
  checkRateLimit: vi.fn(),
}))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))
vi.mock('@/server/rate-limit', () => ({ checkRateLimit }))

import { POST } from '../src/app/api/v1/auth/reset-password/route'

const makeRequest = (body: unknown, headers: HeadersInit = {}) => new NextRequest(
  'http://localhost/api/v1/auth/reset-password',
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

const validBody = { token: 'one-time-reset-token-with-enough-entropy', password: 'a-very-long-new-password' }

describe('POST member reset password', () => {
  beforeEach(() => {
    getPayloadClient.mockReset()
    checkRateLimit.mockReset()
    checkRateLimit.mockResolvedValue({ allowed: true, remaining: 9, resetAt: Date.now() + 60_000 })
  })

  afterEach(() => vi.unstubAllEnvs())

  it('rejects cross-site requests before rate limiting or validating the token', async () => {
    const response = await POST(makeRequest(validBody, {
      origin: 'https://attacker.example',
      'sec-fetch-site': 'cross-site',
    }))

    expect(response.status).toBe(403)
    expect(checkRateLimit).not.toHaveBeenCalled()
    expect(getPayloadClient).not.toHaveBeenCalled()
  })

  it('sets a new HttpOnly member cookie and does not expose its JWT in JSON', async () => {
    const resetPassword = vi.fn().mockResolvedValue({
      user: { id: 7, email: 'member@example.com', displayName: 'FDE Member', status: 'active' },
      token: 'new-member-session-jwt',
      exp: Math.floor(Date.now() / 1000) + 1800,
    })
    getPayloadClient.mockResolvedValue({ resetPassword })

    const response = await POST(makeRequest(validBody))
    const body = await response.text()
    const cookie = response.headers.get('set-cookie') || ''

    expect(response.status).toBe(200)
    expect(resetPassword).toHaveBeenCalledWith({
      collection: 'members',
      overrideAccess: true,
      data: validBody,
    })
    expect(cookie).toContain('fdehub-member-token=new-member-session-jwt')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=lax')
    expect(body).not.toContain('new-member-session-jwt')
    expect(body).toContain('密码已重置')
  })

  it('does not establish a session for a suspended account', async () => {
    const resetPassword = vi.fn().mockResolvedValue({
      user: { id: 8, email: 'suspended@example.com', status: 'suspended' },
      token: 'must-not-be-set',
      exp: Math.floor(Date.now() / 1000) + 1800,
    })
    getPayloadClient.mockResolvedValue({ resetPassword })

    const response = await POST(makeRequest(validBody))

    expect(response.status).toBe(403)
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  it('returns a generic error for an expired or already used token', async () => {
    const resetError = Object.assign(new Error('secret token detail'), { status: 400 })
    getPayloadClient.mockResolvedValue({ resetPassword: vi.fn().mockRejectedValue(resetError) })

    const response = await POST(makeRequest(validBody))
    const body = await response.text()

    expect(response.status).toBe(400)
    expect(body).toContain('invalid or has expired')
    expect(body).not.toContain('secret token detail')
  })

  it('enforces the minimum new password length', async () => {
    const response = await POST(makeRequest({ token: validBody.token, password: 'short' }))

    expect(response.status).toBe(422)
    expect(getPayloadClient).not.toHaveBeenCalled()
  })

  it('fails closed when the shared rate limiter is unavailable', async () => {
    checkRateLimit.mockResolvedValue({ allowed: false, remaining: 0, resetAt: Date.now(), unavailable: true })

    const response = await POST(makeRequest(validBody))

    expect(response.status).toBe(503)
    expect(getPayloadClient).not.toHaveBeenCalled()
  })
})
