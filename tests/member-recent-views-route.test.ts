import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember, resolvePublicMemberContent, findPublicMemberContent } = vi.hoisted(() => ({
  getActiveMember: vi.fn(),
  resolvePublicMemberContent: vi.fn(),
  findPublicMemberContent: vi.fn(),
}))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/member-content', () => ({ resolvePublicMemberContent, findPublicMemberContent }))
vi.mock('@/server/api-response', () => ({
  apiFailure: (_headers: Headers, status: number, code: string, message: string) =>
    Response.json({ error: { code, message } }, { status }),
  apiSuccess: (_headers: Headers, data: unknown) => Response.json({ data }),
}))

import { DELETE, GET, POST } from '../src/app/api/v1/me/recent-views/route'

const user = { id: 7, collection: 'members', status: 'active' }
const target = { id: '12', slug: 'fde-basics', title: 'FDE Basics', summary: 'An FDE introduction.' }
const makeRequest = (method: string, body?: unknown) => new NextRequest(
  'http://localhost/api/v1/me/recent-views',
  {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  },
)

describe('member recent view routes', () => {
  beforeEach(() => {
    getActiveMember.mockReset()
    resolvePublicMemberContent.mockReset()
    findPublicMemberContent.mockReset()
  })

  it('requires an active member session', async () => {
    getActiveMember.mockResolvedValue(null)
    expect((await POST(makeRequest('POST', { targetType: 'content', targetId: '12' }))).status).toBe(401)
    expect((await GET(makeRequest('GET'))).status).toBe(401)
  })

  it('records a newly viewed published item and caps history at 30', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ docs: Array.from({ length: 31 }, (_, index) => ({ id: index + 1 })) })
    const create = vi.fn().mockResolvedValue({ id: 88 })
    const remove = vi.fn().mockResolvedValue({})
    getActiveMember.mockResolvedValue({ payload: { find, create, delete: remove }, user })
    resolvePublicMemberContent.mockResolvedValue(target)

    const response = await POST(makeRequest('POST', { targetType: 'content', targetId: '12' }))

    expect(response.status).toBe(200)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'member-recent-views',
      data: expect.objectContaining({ member: 7, targetType: 'content', targetId: '12', viewedAt: expect.any(String) }),
      overrideAccess: true,
    }))
    expect(remove).toHaveBeenCalledTimes(1)
    expect(remove).toHaveBeenCalledWith({ collection: 'member-recent-views', id: 31, overrideAccess: true })
  })

  it('updates the existing member-item pair instead of creating duplicates', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 44 }] })
      .mockResolvedValueOnce({ docs: [] })
    const update = vi.fn().mockResolvedValue({ id: 44 })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, update, create, delete: vi.fn() }, user })
    resolvePublicMemberContent.mockResolvedValue(target)

    const response = await POST(makeRequest('POST', { targetType: 'content', targetId: '12' }))

    expect(response.status).toBe(200)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'member-recent-views',
      id: 44,
      data: expect.objectContaining({ title: 'FDE Basics', viewedAt: expect.any(String) }),
      overrideAccess: true,
    }))
    expect(create).not.toHaveBeenCalled()
  })

  it('does not record content that is no longer public', async () => {
    const find = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create: vi.fn() }, user })
    resolvePublicMemberContent.mockResolvedValue(null)
    const response = await POST(makeRequest('POST', { targetType: 'cases', targetId: '18' }))
    expect(response.status).toBe(404)
    expect(find).not.toHaveBeenCalled()
  })

  it('returns only revalidated history for the current member', async () => {
    const find = vi.fn().mockResolvedValue({
      docs: [{ id: 9, targetType: 'content', targetId: '12', viewedAt: '2026-12-10T00:00:00.000Z' }],
    })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    findPublicMemberContent.mockResolvedValue(new Map([['12', target]]))
    const response = await GET(makeRequest('GET'))
    const body = await response.json()
    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'member-recent-views',
      where: { member: { equals: 7 } },
      user,
      overrideAccess: false,
    }))
    expect(body.data.items[0]).toMatchObject({ title: 'FDE Basics', href: '/academy/fde-basics' })
  })

  it('clears only the current member recent views', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 11 }, { id: 12 }] })
    const remove = vi.fn().mockResolvedValue({})
    getActiveMember.mockResolvedValue({ payload: { find, delete: remove }, user })

    const response = await DELETE(makeRequest('DELETE'))

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { deleted: 2 } })
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'member-recent-views',
      where: { member: { equals: 7 } },
      limit: 30,
      overrideAccess: true,
    }))
    expect(remove).toHaveBeenNthCalledWith(1, { collection: 'member-recent-views', id: 11, overrideAccess: true })
    expect(remove).toHaveBeenNthCalledWith(2, { collection: 'member-recent-views', id: 12, overrideAccess: true })
  })

})
