import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember } = vi.hoisted(() => ({ getActiveMember: vi.fn() }))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/rate-limit', () => ({
  checkRateLimit: vi.fn(() => ({ allowed: true, resetAt: Date.now() + 60_000 })),
}))

import { GET, PATCH } from '../src/app/api/v1/me/community-posts/[postId]/route'

const user = { id: 7, collection: 'members', status: 'active' }
const editable = {
  id: 22,
  postType: 'practice',
  title: 'A practical FDE delivery story',
  topic: 'Agent Engineering',
  summary: 'A concrete story about production deployment.',
  body: {
    root: {
      type: 'root',
      children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Original text.' }] }],
    },
  },
  status: 'revision_requested',
  moderationNote: 'Please redact client identifying details.',
}
const body = {
  postType: 'practice',
  title: 'A practical FDE delivery story',
  topic: 'Agent Engineering',
  summary: 'A revised story about production deployment.',
  body: {
    root: {
      type: 'root',
      children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Revised text with client details removed.' }] }],
      direction: null,
      format: '',
      indent: 0,
      version: 1,
    },
  },
}
const context = (postId = '22') => ({ params: Promise.resolve({ postId }) })
const request = (method: string, value?: unknown) => new NextRequest('http://localhost/api/v1/me/community-posts/22', {
  method,
  headers: value === undefined ? {} : { 'content-type': 'application/json' },
  body: value === undefined ? undefined : JSON.stringify(value),
})

describe('member community post editing', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('requires an active member session for edit reads and writes', async () => {
    getActiveMember.mockResolvedValue(null)
    expect((await GET(request('GET'), context()))!.status).toBe(401)
    expect((await PATCH(request('PATCH', body), context()))!.status).toBe(401)
  })

  it('returns only the authenticated member editable post and its moderation note', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [editable] })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    const response = (await GET(request('GET'), context()))!
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-posts',
      where: { and: [
        { id: { equals: 22 } },
        { author: { equals: 7 } },
        { status: { in: ['draft', 'revision_requested'] } },
      ] },
      overrideAccess: true,
    }))
    expect(result.data.bodyText).toBe('Original text.')
    expect(result.data.moderationNote).toBe('Please redact client identifying details.')
  })

  it('does not expose published, in-review, or another member posts', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [] })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    const response = (await GET(request('GET'), context()))!
    expect(response.status).toBe(404)
  })

  it('resubmits edits for review and clears the old moderation note', async () => {
    const update = vi.fn().mockResolvedValue({ docs: [{ ...editable, ...body, status: 'in_review' }] })
    getActiveMember.mockResolvedValue({ payload: { update }, user })
    const response = (await PATCH(request('PATCH', body), context()))!
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-posts',
      where: { and: [
        { id: { equals: 22 } },
        { author: { equals: 7 } },
        { status: { in: ['draft', 'revision_requested'] } },
      ] },
      data: expect.objectContaining({
        ...body,
        status: 'in_review',
        moderationNote: null,
      }),
      overrideAccess: true,
      user,
    }))
    expect(result.data.status).toBe('in_review')
  })

  it('rejects malformed targets and invalid content', async () => {
    getActiveMember.mockResolvedValue({ payload: { find: vi.fn() }, user })
    const badID = (await GET(request('GET'), context('../1')) )!
    expect(badID.status).toBe(400)
    const badPayload = (await PATCH(request('PATCH', { ...body, title: 'short' }), context()))!
    expect(badPayload.status).toBe(422)
  })

  it('refuses updates after the original post has moved out of an editable state', async () => {
    const update = vi.fn().mockResolvedValue({ docs: [] })
    getActiveMember.mockResolvedValue({ payload: { update }, user })
    const response = (await PATCH(request('PATCH', body), context()))!
    expect(response.status).toBe(404)
  })
})
