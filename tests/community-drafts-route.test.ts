import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember, checkRateLimit } = vi.hoisted(() => ({
  getActiveMember: vi.fn(),
  checkRateLimit: vi.fn(),
}))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/rate-limit', () => ({ checkRateLimit }))

import { GET, POST } from '../src/app/api/v1/me/community-posts/route'

const activeUser = { id: 7, collection: 'members', status: 'active' }
const baseURL = 'http://localhost/api/v1/me/community-posts'

function draftBody() {
  return {
    postType: 'discussion',
    title: 'How to build reliable AI agents',
    topic: 'AI Agent',
    summary: 'A practical discussion about production-ready agent engineering.',
    body: {
      root: {
        type: 'root',
        children: [],
        direction: null,
        format: '',
        indent: 0,
        version: 1,
      },
    },
  }
}

describe('member community draft API', () => {
  beforeEach(() => {
    getActiveMember.mockReset()
    checkRateLimit.mockReset()
    checkRateLimit.mockReturnValue({ allowed: true, remaining: 19, resetAt: Date.now() + 60_000 })
  })

  it('creates a private draft owned by the authenticated member', async () => {
    const create = vi.fn().mockResolvedValue({ id: 91, slug: 'reliable-agents', status: 'draft' })
    getActiveMember.mockResolvedValue({ payload: { create }, user: activeUser })

    const request = new NextRequest(baseURL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost' },
      body: JSON.stringify(draftBody()),
    })
    const response = await POST(request)
    const result = await response.json()

    expect(response.status).toBe(201)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-posts',
      draft: false,
      data: expect.objectContaining({
        author: 7,
        status: 'draft',
        moderationNote: null,
      }),
      user: activeUser,
      overrideAccess: true,
    }))
    expect(result.data).toMatchObject({ id: 91, status: 'draft' })
  })

  it('rejects unauthenticated draft creation', async () => {
    getActiveMember.mockResolvedValue(null)
    const request = new NextRequest(baseURL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost' },
      body: JSON.stringify(draftBody()),
    })
    const response = await POST(request)
    expect(response.status).toBe(401)
  })

  it('rejects invalid draft fields before writing', async () => {
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { create }, user: activeUser })
    const request = new NextRequest(baseURL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost' },
      body: JSON.stringify({ ...draftBody(), title: 'short' }),
    })
    const response = await POST(request)
    expect(response.status).toBe(422)
    expect(create).not.toHaveBeenCalled()
  })

  it('lists only the current member own contributions', async () => {
    const find = vi.fn().mockResolvedValue({
      docs: [{ id: 91, title: 'Draft', status: 'draft', author: 7 }],
      page: 1,
      limit: 30,
      totalDocs: 1,
      totalPages: 1,
    })
    getActiveMember.mockResolvedValue({ payload: { find }, user: activeUser })
    const request = new NextRequest(baseURL)
    const response = await GET(request)
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-posts',
      where: { author: { equals: 7 } },
      overrideAccess: true,
    }))
    expect(result.data.items).toHaveLength(1)
  })
})
