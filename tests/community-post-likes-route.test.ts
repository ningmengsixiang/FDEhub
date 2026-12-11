import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember, getPayloadClient, checkRateLimit } = vi.hoisted(() => ({
  getActiveMember: vi.fn(),
  getPayloadClient: vi.fn(),
  checkRateLimit: vi.fn(() => ({ allowed: true, resetAt: Date.now() + 60_000 })),
}))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))
vi.mock('@/server/rate-limit', () => ({ checkRateLimit }))

import { DELETE, GET, POST } from '../src/app/api/v1/community/posts/[postId]/like/route'

const user = { id: 7, collection: 'members', status: 'active' }
const context = (postId = '12') => ({ params: Promise.resolve({ postId }) })
const request = (headers: HeadersInit = {}) => new NextRequest('http://localhost/api/v1/community/posts/12/like', { headers: { 'content-type': 'application/json', ...Object.fromEntries(new Headers(headers).entries()) } })

describe('community post like routes', () => {
  beforeEach(() => {
    getActiveMember.mockReset()
    getPayloadClient.mockReset()
    checkRateLimit.mockClear()
  })

  it('returns public like count and authenticated member state', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 12 }] })
      .mockResolvedValueOnce({ totalDocs: 9 })
      .mockResolvedValueOnce({ docs: [{ id: 44 }] })
    getActiveMember.mockResolvedValue({ payload: { find }, user })

    const response = (await GET(request(), context()))!
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(result.data).toMatchObject({ postId: 12, liked: true, likeCount: 9 })
    expect(find).toHaveBeenNthCalledWith(1, expect.objectContaining({
      collection: 'community-posts',
      where: { and: [
        { id: { equals: 12 } },
        { status: { equals: 'published' } },
        { publishedAt: { less_than_equal: expect.any(String) } },
      ] },
    }))
    expect(find).toHaveBeenNthCalledWith(3, expect.objectContaining({
      collection: 'community-post-likes',
      where: { and: [{ member: { equals: 7 } }, { post: { equals: 12 } }] },
    }))
  })

  it('allows anonymous visitors to read published like counts', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 12 }] })
      .mockResolvedValueOnce({ totalDocs: 3 })
    getActiveMember.mockResolvedValue(null)
    getPayloadClient.mockResolvedValue({ find })

    const response = (await GET(request(), context()))!
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { liked: false, likeCount: 3 } })
  })

  it('requires an active member to create a like', async () => {
    getActiveMember.mockResolvedValue(null)
    const response = (await POST(request(), context()))!
    expect(response.status).toBe(401)
  })

  it('rejects cross-site like mutations before touching the session', async () => {
    const response = (await POST(request({ origin: 'https://attacker.example', 'sec-fetch-site': 'cross-site' }), context()))!
    expect(response.status).toBe(403)
    expect(getActiveMember).not.toHaveBeenCalled()
  })

  it('creates a single like for a published post', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 12 }] })
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ totalDocs: 1 })
    const create = vi.fn().mockResolvedValue({ id: 55 })
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })

    const response = (await POST(request(), context()))!
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-post-likes',
      data: { member: 7, post: 12 },
      overrideAccess: true,
    }))
    expect(result.data).toMatchObject({ liked: true, alreadyLiked: false, likeCount: 1 })
  })

  it('is idempotent if the member already liked the post', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 12 }] })
      .mockResolvedValueOnce({ docs: [{ id: 55 }] })
      .mockResolvedValueOnce({ totalDocs: 1 })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })

    const response = (await POST(request(), context()))!
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { liked: true, alreadyLiked: true } })
    expect(create).not.toHaveBeenCalled()
  })

  it('refuses to like an unpublished post', async () => {
    const find = vi.fn().mockResolvedValueOnce({ docs: [] })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })

    const response = (await POST(request(), context()))!
    expect(response.status).toBe(404)
    expect(create).not.toHaveBeenCalled()
  })

  it('deletes only the authenticated member like', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 55 }] })
      .mockResolvedValueOnce({ totalDocs: 8 })
    const remove = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, delete: remove }, user })

    const response = (await DELETE(request(), context()))!
    expect(response.status).toBe(200)
    expect(find).toHaveBeenNthCalledWith(1, expect.objectContaining({
      where: { and: [{ member: { equals: 7 } }, { post: { equals: 12 } }] },
    }))
    expect(remove).toHaveBeenCalledWith({ collection: 'community-post-likes', id: 55, overrideAccess: true })
    expect(await response.json()).toMatchObject({ data: { liked: false, deleted: true, likeCount: 8 } })
  })

  it('rejects malformed post IDs', async () => {
    getActiveMember.mockResolvedValue({ payload: { find: vi.fn() }, user })
    expect((await GET(request(), context('0')) )!.status).toBe(400)
  })
})
