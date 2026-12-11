import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember } = vi.hoisted(() => ({ getActiveMember: vi.fn() }))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/api-response', () => ({
  apiFailure: (_headers: Headers, status: number, code: string, message: string) =>
    Response.json({ error: { code, message } }, { status }),
  apiSuccess: (_headers: Headers, data: unknown) => Response.json({ data }),
}))

import { GET } from '../src/app/api/v1/me/inquiries/route'

const user = { id: 7, collection: 'members', status: 'active' }
const request = (limit = '') => new NextRequest(`http://localhost/api/v1/me/inquiries${limit}`)

describe('GET member-owned inquiry history', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('requires an active member session', async () => {
    getActiveMember.mockResolvedValue(null)
    const response = await GET(request())
    expect(response.status).toBe(401)
  })

  it('queries only the current member and returns a safe public projection', async () => {
    const find = vi.fn().mockResolvedValue({
      docs: [{
        id: 45,
        inquiryNo: 'FDE-2026-ABC12345',
        serviceType: 'ai_deployment',
        description: 'Help us plan a production Agent rollout.',
        contactEmail: 'member@example.com',
        contactPhone: null,
        displayName: 'FDE Member',
        company: 'Example Co',
        industry: 'Software',
        status: 'evaluating',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-02T00:00:00.000Z',
        closedAt: null,
        assignedTo: { id: 2, email: 'ops@example.com' },
        source: 'website',
      }],
      page: 1,
      limit: 30,
      totalDocs: 1,
      totalPages: 1,
    })
    getActiveMember.mockResolvedValue({ payload: { find }, user })

    const response = await GET(request())
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'inquiries',
      where: { member: { equals: 7 } },
      sort: '-createdAt',
      overrideAccess: true,
    }))
    expect(body.data.items[0]).toEqual({
      id: 45,
      inquiryNo: 'FDE-2026-ABC12345',
      serviceType: 'ai_deployment',
      description: 'Help us plan a production Agent rollout.',
      contactEmail: 'member@example.com',
      contactPhone: null,
      displayName: 'FDE Member',
      company: 'Example Co',
      industry: 'Software',
      status: 'evaluating',
      statusLabel: '评估中',
      submittedAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
      closedAt: null,
    })
    expect(body.data.items[0]).not.toHaveProperty('assignedTo')
    expect(body.data.items[0]).not.toHaveProperty('source')
    expect(body.data.items[0]).not.toHaveProperty('notes')
  })

  it('does not expose internal spam status to the member', async () => {
    const find = vi.fn().mockResolvedValue({
      docs: [{
        id: 46,
        inquiryNo: 'FDE-2026-XYZ12345',
        serviceType: 'other',
        description: 'A suspicious request.',
        status: 'spam',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      }],
      page: 1,
      limit: 30,
      totalDocs: 1,
      totalPages: 1,
    })
    getActiveMember.mockResolvedValue({ payload: { find }, user })

    const response = await GET(request())
    const body = await response.json()

    expect(body.data.items[0]).toMatchObject({ status: 'closed', statusLabel: '已结束' })
    expect(body.data.items[0].status).not.toBe('spam')
  })

  it('bounds the requested page size', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [], page: 1, limit: 50, totalDocs: 0, totalPages: 0 })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    await GET(request('?limit=999'))
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ limit: 50 }))
  })
})
