import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember, getPayloadClient } = vi.hoisted(() => ({
  getActiveMember: vi.fn(),
  getPayloadClient: vi.fn(),
}))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))

import { GET } from '../src/app/api/v1/community/posts/route'

const user = { id: 7, collection: 'members', status: 'active' }
const request = (query = 'feed=following') => new NextRequest(`http://localhost/api/v1/community/posts?${query}`)

describe('community following feed', () => {
  beforeEach(() => {
    getActiveMember.mockReset()
    getPayloadClient.mockReset()
  })

  it('requires an active member session for the following feed', async () => {
    getActiveMember.mockResolvedValue(null)
    getPayloadClient.mockResolvedValue({ find: vi.fn() })
    const response = (await GET(request()))!
    expect(response.status).toBe(401)
  })

  it('returns an empty following feed without querying posts when the member follows nobody', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [] })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    const response = (await GET(request()) )!
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      data: { feed: 'following', items: [], pagination: { total: 0 } },
    })
    expect(find).toHaveBeenCalledTimes(1)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'member-follows',
      where: { follower: { equals: 7 } },
      user,
      overrideAccess: false,
    }))
  })

  it('loads only published posts from currently active followed members', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ followed: 12 }, { followed: { id: 13 } }] })
      .mockResolvedValueOnce({ docs: [{ id: 12 }, { id: 13 }] })
      .mockResolvedValueOnce({
        docs: [{
          id: 44,
          slug: 'fde-post',
          title: 'A public FDE post',
          topic: 'Agent',
          summary: 'An engineering practice.',
          postType: 'practice',
          status: 'published',
          author: { id: 12, displayName: 'Engineer', jobTitle: 'FDE', email: 'private@example.com' },
          publishedAt: '2026-12-11T00:00:00Z',
        }],
        page: 1, limit: 12, totalDocs: 1, totalPages: 1,
      })
    getActiveMember.mockResolvedValue({ payload: { find }, user })

    const response = (await GET(request('feed=following&page=1&pageSize=12&q=agent')) )!
    const result = await response.json()
    expect(response.status).toBe(200)
    expect(find).toHaveBeenNthCalledWith(3, expect.objectContaining({
      collection: 'community-posts',
      where: { and: [
        { status: { equals: 'published' } },
        { publishedAt: { less_than_equal: expect.any(String) } },
        { author: { in: [12, 13] } },
        { or: [
          { title: { like: 'agent' } },
          { summary: { like: 'agent' } },
          { topic: { like: 'agent' } },
        ] },
      ] },
      page: 1,
      limit: 12,
      overrideAccess: false,
      user,
    }))
    expect(result.data.items[0]).toMatchObject({
      id: 44,
      author: { id: 12, displayName: 'Engineer', jobTitle: 'FDE' },
    })
    expect(result.data.items[0].author).not.toHaveProperty('email')
  })

  it('validates feed names', async () => {
    getActiveMember.mockResolvedValue(null)
    getPayloadClient.mockResolvedValue({ find: vi.fn() })
    const response = (await GET(request('feed=unknown')) )!
    expect(response.status).toBe(422)
  })
})
