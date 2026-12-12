import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember, getPayloadClient } = vi.hoisted(() => ({
  getActiveMember: vi.fn(),
  getPayloadClient: vi.fn(),
}))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))

import { GET } from '../src/app/api/v1/community/posts/[postId]/route'

const user = { id: 7, collection: 'members', status: 'active' }
const context = (postId: string) => ({ params: Promise.resolve({ postId }) })
const request = (postId: string) => new NextRequest(`http://localhost/api/v1/community/posts/${encodeURIComponent(postId)}`)

const publicPost = {
  id: 44,
  slug: 'fde-post',
  postType: 'practice',
  title: 'A public FDE post',
  topic: 'Agent',
  summary: 'A public engineering practice.',
  body: { root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Full post body' }] }] } },
  author: { id: 12, displayName: 'Engineer', jobTitle: 'FDE', email: 'private@example.com' },
  status: 'published',
  publishedAt: '2026-12-10T00:00:00.000Z',
  createdAt: '2026-12-09T00:00:00.000Z',
  updatedAt: '2026-12-10T00:00:00.000Z',
  moderationNote: 'Internal moderation note',
}

describe('GET /api/v1/community/posts/{postId}', () => {
  beforeEach(() => {
    getActiveMember.mockReset()
    getPayloadClient.mockReset()
    getActiveMember.mockResolvedValue(null)
  })

  it('returns a published post by slug with only public author fields', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [publicPost] })
    getPayloadClient.mockResolvedValue({ find })

    const response = await GET(request('fde-post'), context('fde-post'))
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(result.data).toMatchObject({
      id: 44,
      slug: 'fde-post',
      body: publicPost.body,
      author: { id: 12, displayName: 'Engineer', jobTitle: 'FDE' },
    })
    expect(result.data.author).not.toHaveProperty('email')
    expect(result.data).not.toHaveProperty('moderationNote')
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-posts',
      limit: 1,
      depth: 1,
      overrideAccess: false,
    }))
    const where = find.mock.calls[0][0].where
    expect(JSON.stringify(where)).toContain('publishedAt')
    expect(JSON.stringify(where)).toContain('less_than_equal')
  })

  it('allows a member to read their own unpublished post and moderation note', async () => {
    const ownPost = {
      ...publicPost,
      author: { id: 7, displayName: 'My account', jobTitle: 'FDE', email: 'private@example.com' },
      status: 'in_review',
      publishedAt: null,
      moderationNote: '请补充复现步骤。',
    }
    const find = vi.fn().mockResolvedValue({ docs: [ownPost] })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    const response = await GET(request('44'), context('44'))
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(result.data.status).toBe('in_review')
    expect(result.data.moderationNote).toBe('请补充复现步骤。')
    expect(result.data.author).not.toHaveProperty('email')
    expect(JSON.stringify(find.mock.calls[0][0].where)).toContain('"author":{"equals":7}')
  })

  it('does not expose another member unpublished post', async () => {
    const find = vi.fn().mockResolvedValue({
      docs: [{ ...publicPost, author: { id: 99, displayName: 'Other', email: 'other@example.com' }, status: 'in_review', publishedAt: null }],
    })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    const response = await GET(request('fde-post'), context('fde-post'))

    expect(response.status).toBe(404)
    expect((await response.json()).error.code).toBe('RESOURCE_NOT_FOUND')
  })

  it('does not expose a scheduled post before its publish time', async () => {
    const scheduledPost = { ...publicPost, publishedAt: new Date(Date.now() + 60_000).toISOString() }
    const find = vi.fn().mockResolvedValue({ docs: [scheduledPost] })
    getPayloadClient.mockResolvedValue({ find })

    const response = await GET(request('fde-post'), context('fde-post'))

    expect(response.status).toBe(404)
  })

  it('rejects malformed references without querying the CMS', async () => {
    const find = vi.fn()
    getPayloadClient.mockResolvedValue({ find })
    const response = await GET(request('bad/reference'), context('bad/reference'))

    expect(response.status).toBe(400)
    expect(find).not.toHaveBeenCalled()
  })
})
