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

import { GET, POST } from '../src/app/api/v1/community/posts/[postId]/comments/route'
import { DELETE } from '../src/app/api/v1/community/comments/[commentId]/route'

const user = { id: 7, collection: 'members', status: 'active' }
const context = (postId = '12') => ({ params: Promise.resolve({ postId }) })
const commentContext = (commentId = '55') => ({ params: Promise.resolve({ commentId }) })
const request = (method: string, body?: unknown, url = 'http://localhost/api/v1/community/posts/12/comments') => new NextRequest(url, {
  method,
  headers: body === undefined ? {} : { 'content-type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
})

describe('community comment routes', () => {
  beforeEach(() => {
    getActiveMember.mockReset()
    getPayloadClient.mockReset()
    checkRateLimit.mockClear()
  })

  it('lists only approved public comments for anonymous visitors', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 12 }] })
      .mockResolvedValueOnce({
        docs: [{ id: 55, body: 'Approved comment', createdAt: '2026-12-11T00:00:00Z', status: 'approved', member: { id: 8, displayName: 'A Member' } }],
        page: 1, limit: 30, totalDocs: 1, totalPages: 1,
      })
    getActiveMember.mockResolvedValue(null)
    getPayloadClient.mockResolvedValue({ find })

    const response = (await GET(request('GET'), context()))!
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(find).toHaveBeenNthCalledWith(1, expect.objectContaining({
      collection: 'community-posts',
      where: { and: [
        { id: { equals: 12 } },
        { status: { equals: 'published' } },
        { publishedAt: { less_than_equal: expect.any(String) } },
      ] },
    }))
    expect(find).toHaveBeenNthCalledWith(2, expect.objectContaining({
      collection: 'community-comments',
      where: { and: [
        { post: { equals: 12 } },
        { or: [{ status: { equals: 'approved' } }] },
      ] },
    }))
    expect(result.data.items[0]).not.toHaveProperty('status')
    expect(result.data.items[0].member.displayName).toBe('A Member')
  })

  it('allows a member to see approved comments and their own pending comments', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 12 }] })
      .mockResolvedValueOnce({
        docs: [
          { id: 1, body: 'Public', status: 'approved', member: { id: 8, displayName: 'Public User' } },
          { id: 2, body: 'My pending', status: 'pending', member: { id: 7, displayName: 'Me' } },
        ],
        page: 1, limit: 30, totalDocs: 2, totalPages: 1,
      })
    getActiveMember.mockResolvedValue({ payload: { find }, user })

    const response = (await GET(request('GET'), context()))!
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(find).toHaveBeenNthCalledWith(2, expect.objectContaining({
      where: { and: [
        { post: { equals: 12 } },
        { or: [
          { status: { equals: 'approved' } },
          { and: [{ member: { equals: 7 } }, { status: { equals: 'pending' } }] },
        ] },
      ] },
    }))
    expect(result.data.items[0]).not.toHaveProperty('status')
    expect(result.data.items[1].status).toBe('pending')
  })

  it('requires an active member to create a comment', async () => {
    getActiveMember.mockResolvedValue(null)
    const response = (await POST(request('POST', { body: 'A thoughtful community response.' }), context()))!
    expect(response.status).toBe(401)
  })

  it('submits comments to moderation instead of publishing them immediately', async () => {
    const find = vi.fn().mockResolvedValueOnce({ docs: [{ id: 12 }] })
    const create = vi.fn().mockResolvedValue({ id: 55, status: 'pending', createdAt: '2026-12-11T00:00:00Z' })
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })

    const response = (await POST(request('POST', { body: 'A useful comment with more context.' }), context()))!
    expect(response.status).toBe(201)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-comments',
      data: { post: 12, member: 7, body: 'A useful comment with more context.', status: 'pending' },
      overrideAccess: true,
    }))
    expect(await response.json()).toMatchObject({ data: { status: 'pending' } })
  })

  it('rejects comments on unpublished posts', async () => {
    const find = vi.fn().mockResolvedValueOnce({ docs: [] })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })
    const response = (await POST(request('POST', { body: 'A useful comment with more context.' }), context()))!
    expect(response.status).toBe(404)
    expect(create).not.toHaveBeenCalled()
  })

  it('validates length and origin before creating a comment', async () => {
    const find = vi.fn()
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })
    const short = (await POST(request('POST', { body: 'x' }), context()))!
    expect(short.status).toBe(422)
    const origin = new NextRequest('http://localhost/api/v1/community/posts/12/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
      body: JSON.stringify({ body: 'A useful comment with more context.' }),
    })
    const crossOrigin = (await POST(origin, context()))!
    expect(crossOrigin.status).toBe(403)
    expect(find).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it('allows only the owner to delete a pending comment', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 55 }] })
    const remove = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, delete: remove }, user })
    const response = (await DELETE(request('DELETE', undefined, 'http://localhost/api/v1/community/comments/55'), commentContext()))!
    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-comments',
      where: { and: [
        { id: { equals: 55 } },
        { member: { equals: 7 } },
        { status: { equals: 'pending' } },
      ] },
      overrideAccess: true,
    }))
    expect(remove).toHaveBeenCalledWith({ collection: 'community-comments', id: 55, overrideAccess: true })
  })
})
