import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember, getPayloadClient, checkRateLimit } = vi.hoisted(() => ({
  getActiveMember: vi.fn(),
  getPayloadClient: vi.fn(),
  checkRateLimit: vi.fn(),
}))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))
vi.mock('@/server/rate-limit', () => ({ checkRateLimit }))

import { GET, POST } from '../src/app/api/v1/community/posts/route'

const activeUser = { id: 7, collection: 'members', status: 'active' }
const requestURL = 'http://localhost/api/v1/community/posts'

function session(payload: Record<string, unknown> = {}) {
  return { payload, user: activeUser }
}

function postBody() {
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

describe('community routes use the shared cookie-aware member session', () => {
  beforeEach(() => {
    getActiveMember.mockReset()
    getPayloadClient.mockReset()
    checkRateLimit.mockReset()
    checkRateLimit.mockReturnValue({ allowed: true, remaining: 4, resetAt: Date.now() + 60_000 })
  })

  it('uses the member session to include the member-owned unpublished post', async () => {
    const find = vi.fn().mockResolvedValue({
      docs: [{
        id: 44,
        slug: 'my-pending-post',
        postType: 'discussion',
        title: 'My pending post',
        topic: 'AI Agent',
        summary: 'Pending moderation post.',
        author: { id: 7, displayName: 'FDE Member', jobTitle: 'Engineer' },
        status: 'in_review',
        moderationNote: 'Please add more detail.',
        publishedAt: null,
      }],
      page: 1,
      limit: 12,
      totalDocs: 1,
      totalPages: 1,
    })
    const payload = { find }
    getActiveMember.mockResolvedValue(session(payload))

    const request = new NextRequest(requestURL, {
      headers: { cookie: 'fdehub-member-token=browser.jwt.value' },
    })
    const response = await GET(request)
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(getActiveMember).toHaveBeenCalledWith(request)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-posts',
      where: {
        and: [{
          or: [
            { and: [
              { status: { equals: 'published' } },
              { publishedAt: { less_than_equal: expect.any(String) } },
            ] },
            { and: [
              { author: { equals: 7 } },
              { status: { in: ['draft', 'in_review', 'revision_requested', 'rejected'] } },
            ] },
          ],
        }],
      },
      user: activeUser,
      overrideAccess: false,
    }))
    expect(result.data.items[0]).toMatchObject({
      id: 44,
      status: 'in_review',
      moderationNote: 'Please add more detail.',
    })
  })

  it('allows a logged-in member to submit a post through the same session resolver', async () => {
    const create = vi.fn().mockResolvedValue({ id: 45, slug: 'agent-discussion', status: 'in_review' })
    const payload = { create }
    getActiveMember.mockResolvedValue(session(payload))

    const request = new NextRequest(requestURL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost',
        cookie: 'fdehub-member-token=browser.jwt.value',
      },
      body: JSON.stringify(postBody()),
    })
    const response = await POST(request)
    const result = await response.json()

    expect(response.status).toBe(201)
    expect(getActiveMember).toHaveBeenCalledWith(request)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-posts',
      data: expect.objectContaining({ author: 7 }),
      user: activeUser,
      overrideAccess: false,
    }))
    expect(result.data.id).toBe(45)
  })
})
