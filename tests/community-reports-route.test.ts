import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember, checkRateLimit } = vi.hoisted(() => ({
  getActiveMember: vi.fn(),
  checkRateLimit: vi.fn(() => ({ allowed: true, resetAt: Date.now() + 60_000 })),
}))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/rate-limit', () => ({ checkRateLimit }))

import { POST } from '../src/app/api/v1/community/reports/route'

const user = { id: 7, collection: 'members', status: 'active' }
const body = { targetType: 'post', targetId: '12', reason: 'spam', description: 'Repeated promotional content.' }
const request = (value: unknown) => new NextRequest('http://localhost/api/v1/community/reports', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(value),
})

describe('community report route', () => {
  beforeEach(() => {
    getActiveMember.mockReset()
    checkRateLimit.mockClear()
  })

  it('requires an active member session', async () => {
    getActiveMember.mockResolvedValue(null)
    expect((await POST(request(body)))!.status).toBe(401)
  })

  it('creates a report only for a currently visible post', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 12 }] })
      .mockResolvedValueOnce({ docs: [] })
    const create = vi.fn().mockResolvedValue({ id: 90 })
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })

    const response = (await POST(request(body)))!
    expect(response.status).toBe(201)
    expect(find).toHaveBeenNthCalledWith(1, expect.objectContaining({
      collection: 'community-posts',
      where: { and: [
        { id: { equals: 12 } },
        { status: { equals: 'published' } },
        { publishedAt: { less_than_equal: expect.any(String) } },
      ] },
    }))
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-reports',
      data: expect.objectContaining({
        reporter: 7,
        targetType: 'post',
        targetId: '12',
        reason: 'spam',
        status: 'new',
      }),
      overrideAccess: true,
    }))
  })

  it('is idempotent for a duplicate report from the same member and target', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 12 }] })
      .mockResolvedValueOnce({ docs: [{ id: 90 }] })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })

    const response = (await POST(request(body)))!
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { id: 90, alreadySubmitted: true } })
    expect(create).not.toHaveBeenCalled()
  })

  it('does not accept reports for private or unpublished comments', async () => {
    const find = vi.fn().mockResolvedValueOnce({ docs: [] })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })
    const response = (await POST(request({ ...body, targetType: 'comment', targetId: '55' })))!
    expect(response.status).toBe(404)
    expect(create).not.toHaveBeenCalled()
  })

  it('validates report target IDs and rejects cross-origin requests', async () => {
    const find = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create: vi.fn() }, user })
    expect((await POST(request({ ...body, targetId: '0' })))!.status).toBe(422)
    const crossOrigin = new NextRequest('http://localhost/api/v1/community/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
      body: JSON.stringify(body),
    })
    expect((await POST(crossOrigin))!.status).toBe(403)
    expect(find).not.toHaveBeenCalled()
  })
  it('does not report an approved comment when its parent post is no longer public', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 55, post: { id: 12 } }] })
      .mockResolvedValueOnce({ docs: [] })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })

    const response = (await POST(request({ ...body, targetType: 'comment', targetId: '55' })))!
    expect(response.status).toBe(404)
    expect(find).toHaveBeenNthCalledWith(2, expect.objectContaining({
      collection: 'community-posts',
      where: { and: [
        { id: { equals: 12 } },
        { status: { equals: 'published' } },
        { publishedAt: { less_than_equal: expect.any(String) } },
      ] },
    }))
    expect(create).not.toHaveBeenCalled()
  })

})
