import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getPayloadClient, getActiveMember, checkRateLimit } = vi.hoisted(() => ({
  getPayloadClient: vi.fn(),
  getActiveMember: vi.fn(),
  checkRateLimit: vi.fn(),
}))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/rate-limit', () => ({ checkRateLimit }))

import { POST } from '../src/app/api/v1/inquiries/route'

const member = { id: 7, collection: 'members', status: 'active' }
const body = {
  serviceType: 'ai_deployment',
  description: 'We need help planning a safe production deployment for enterprise AI agents.',
  contactEmail: 'member@example.com',
  contactPhone: '',
  displayName: 'FDE Member',
  company: 'Example Co',
  industry: 'Software',
  consent: true,
  website: '',
}
const request = (data: unknown, fetchSite?: string) => new NextRequest('http://localhost/api/v1/inquiries', {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    origin: 'http://localhost',
    ...(fetchSite ? { 'sec-fetch-site': fetchSite } : {}),
  },
  body: JSON.stringify(data),
})

describe('POST inquiry membership linking', () => {
  beforeEach(() => {
    getPayloadClient.mockReset()
    getActiveMember.mockReset()
    checkRateLimit.mockReset()
    checkRateLimit.mockReturnValue({ allowed: true, remaining: 4, resetAt: Date.now() + 60_000 })
  })

  it('rejects cross-site browser submissions before applying business logic', async () => {
    const response = await POST(request(body, 'cross-site'))

    expect(response.status).toBe(403)
    expect(checkRateLimit).not.toHaveBeenCalled()
    expect(getPayloadClient).not.toHaveBeenCalled()
    expect(getActiveMember).not.toHaveBeenCalled()
  })

  it('links a consultation submitted during an active member session', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 90,
      inquiryNo: 'FDE-2026-ABC12345',
      status: 'new',
    })
    const payload = { create, sendEmail: vi.fn() }
    getPayloadClient.mockResolvedValue(payload)
    getActiveMember.mockResolvedValue({ payload, user: member })

    const response = await POST(request(body))
    const result = await response.json()

    expect(response.status).toBe(201)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'inquiries',
      overrideAccess: true,
      data: expect.objectContaining({
        member: 7,
        serviceType: 'ai_deployment',
        description: body.description,
        contactEmail: 'member@example.com',
      }),
    }))
    expect(result.data.inquiryNo).toBe('FDE-2026-ABC12345')
  })

  it('keeps anonymous consultation submission available without linking a member', async () => {
    const create = vi.fn().mockResolvedValue({ id: 91, inquiryNo: 'FDE-2026-XYZ12345', status: 'new' })
    const payload = { create, sendEmail: vi.fn() }
    getPayloadClient.mockResolvedValue(payload)
    getActiveMember.mockResolvedValue(null)

    const response = await POST(request(body))

    expect(response.status).toBe(201)
    const data = create.mock.calls[0][0].data
    expect(data).not.toHaveProperty('member')
  })

  it('does not persist a honeypot submission or try to resolve member identity', async () => {
    const create = vi.fn()
    getPayloadClient.mockResolvedValue({ create })
    const spam = { ...body, website: 'https://spam.example' }

    const response = await POST(request(spam))

    expect(response.status).toBe(202)
    expect(create).not.toHaveBeenCalled()
    expect(getActiveMember).not.toHaveBeenCalled()
  })
})
