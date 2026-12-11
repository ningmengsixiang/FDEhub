import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember } = vi.hoisted(() => ({ getActiveMember: vi.fn() }))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/api-response', () => ({
  apiFailure: (_headers: Headers, status: number, code: string, message: string) =>
    Response.json({ error: { code, message } }, { status }),
  apiSuccess: (_headers: Headers, data: unknown) => Response.json({ data }),
}))

import { GET } from '../src/app/api/v1/me/community-posts/route'

const user = { id: 7, collection: 'members', status: 'active' }
const request = (limit = '') => new NextRequest(`http://localhost/api/v1/me/community-posts${limit}`)

describe('GET member community submissions', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('requires an active member session', async () => {
    getActiveMember.mockResolvedValue(null)
    const response = await GET(request())
    expect(response.status).toBe(401)
  })

  it('returns only the authenticated member posts with moderation status and notes', async () => {
    const find = vi.fn().mockResolvedValue({
      docs: [{
        id: 22,
        slug: 'my-post',
        postType: 'practice',
        title: 'My engineering case',
        topic: 'Agent',
        summary: 'A field delivery practice story.',
        status: 'revision_requested',
        moderationNote: 'Please remove client-identifiable details.',
        publishedAt: null,
        createdAt: '2026-12-02T00:00:00.000Z',
        updatedAt: '2026-12-03T00:00:00.000Z',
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
      collection: 'community-posts',
      where: { author: { equals: 7 } },
      sort: '-createdAt',
      overrideAccess: true,
    }))
    expect(body.data.items).toEqual([expect.objectContaining({
      id: 22,
      status: 'revision_requested',
      moderationNote: 'Please remove client-identifiable details.',
    })])
  })

  it('bounds the requested page size', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [], page: 1, limit: 50, totalDocs: 0, totalPages: 0 })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    await GET(request('?limit=999'))
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ limit: 50 }))
  })
})
