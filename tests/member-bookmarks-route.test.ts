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
  apiSuccess: (_headers: Headers, data: unknown, status = 200) =>
    Response.json({ data }, { status }),
}))

import { DELETE, GET, POST } from '../src/app/api/v1/me/bookmarks/route'

const user = { id: 7, collection: 'members', status: 'active' }
const target = { id: '12', slug: 'fde-basics', title: 'FDE Basics', summary: 'An FDE introduction.' }
const makeRequest = (method: string, body?: unknown, query = '') => new NextRequest(
  `http://localhost/api/v1/me/bookmarks${query}`,
  {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  },
)

describe('member bookmark routes', () => {
  beforeEach(() => {
    getActiveMember.mockReset()
    resolvePublicMemberContent.mockReset()
    findPublicMemberContent.mockReset()
  })

  it('requires an active member session for writes', async () => {
    getActiveMember.mockResolvedValue(null)
    const response = (await POST(makeRequest('POST', { targetType: 'content', targetId: '12' })))!
    expect(response.status).toBe(401)
  })

  it('stores a bookmark only after the server confirms the content is public', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ docs: [] })
    const create = vi.fn().mockResolvedValue({ id: 50 })
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })
    resolvePublicMemberContent.mockResolvedValue(target)

    const response = (await POST(makeRequest('POST', { targetType: 'content', targetId: '12' })))!
    const body = await response.json()

    expect(response.status).toBe(201)
    expect(body.data).toMatchObject({ id: 50, saved: true, alreadySaved: false })
    expect(resolvePublicMemberContent).toHaveBeenCalledWith(expect.anything(), 'content', '12')
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'member-bookmarks',
      data: expect.objectContaining({
        member: 7,
        targetType: 'content',
        targetId: '12',
        title: 'FDE Basics',
        savedAt: expect.any(String),
      }),
      overrideAccess: true,
    }))
  })

  it('does not save draft or unavailable content', async () => {
    const find = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create: vi.fn() }, user })
    resolvePublicMemberContent.mockResolvedValue(null)

    const response = (await POST(makeRequest('POST', { targetType: 'cases', targetId: '98' })))!

    expect(response.status).toBe(404)
    expect(find).not.toHaveBeenCalled()
  })

  it('is idempotent when the bookmark already exists', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 55 }] })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })
    resolvePublicMemberContent.mockResolvedValue(target)

    const response = (await POST(makeRequest('POST', { targetType: 'content', targetId: '12' })))!

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { id: 55, alreadySaved: true } })
    expect(create).not.toHaveBeenCalled()
  })

  it('lists only the current member bookmarks and revalidates published targets', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 55, targetType: 'content', targetId: '12', savedAt: '2026-12-10T00:00:00.000Z' }] })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    findPublicMemberContent.mockResolvedValue(new Map([['12', target]]))

    const response = (await GET(makeRequest('GET')))!
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'member-bookmarks',
      where: { and: [{ member: { equals: 7 } }] },
      user,
      overrideAccess: false,
    }))
    expect(body.data.items[0]).toMatchObject({
      targetType: 'content',
      targetId: '12',
      title: 'FDE Basics',
      href: '/academy/fde-basics',
    })
  })

  it('deletes only the bookmark owned by the current member', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 55 }] })
    const remove = vi.fn().mockResolvedValue({ id: 55 })
    getActiveMember.mockResolvedValue({ payload: { find, delete: remove }, user })

    const response = (await DELETE(makeRequest('DELETE', { targetType: 'content', targetId: '12' })))!

    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      where: { and: [
        { member: { equals: 7 } },
        { targetType: { equals: 'content' } },
        { targetId: { equals: '12' } },
      ] },
      overrideAccess: true,
    }))
    expect(remove).toHaveBeenCalledWith({ collection: 'member-bookmarks', id: 55, overrideAccess: true })
  })
})
