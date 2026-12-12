import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember } = vi.hoisted(() => ({ getActiveMember: vi.fn() }))
vi.mock('@/server/member-session', () => ({ getActiveMember }))

import { GET } from '../src/app/api/v1/me/follows/route'

const user = { id: 7, collection: 'members', status: 'active' }
const request = (type = 'following') => new NextRequest(`http://localhost/api/v1/me/follows?type=${type}`)

describe('member follow lists', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('requires an active member session', async () => {
    getActiveMember.mockResolvedValue(null)
    expect((await GET(request()))!.status).toBe(401)
  })

  it('lists only profiles the current member follows', async () => {
    const relation = { id: 12, displayName: 'FDE Engineer', jobTitle: 'FDE', bio: 'Builds products.', status: 'active' }
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ followed: relation, createdAt: '2026-12-11T00:00:00Z' }], page: 1, limit: 50, totalDocs: 1, totalPages: 1 })
      .mockResolvedValueOnce({ totalDocs: 1 })
    getActiveMember.mockResolvedValue({ payload: { find }, user })

    const response = (await GET(request('following')) )!
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'member-follows',
      where: { follower: { equals: 7 } },
      overrideAccess: false,
      user,
    }))
    expect(result.data.items[0]).toMatchObject({ id: 12, displayName: 'FDE Engineer', jobTitle: 'FDE' })
    expect(result.data.items[0]).not.toHaveProperty('email')
  })

  it('lists followers rather than following when requested', async () => {
    const relation = { id: 13, displayName: 'Community Member', status: 'active' }
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ follower: relation, createdAt: '2026-12-11T00:00:00Z' }], page: 1, limit: 50, totalDocs: 1, totalPages: 1 })
      .mockResolvedValueOnce({ totalDocs: 1 })
    getActiveMember.mockResolvedValue({ payload: { find }, user })

    const response = (await GET(request('followers')) )!
    expect(response.status).toBe(200)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'member-follows',
      where: { followed: { equals: 7 } },
    }))
    expect(await response.json()).toMatchObject({ data: { type: 'followers', items: [{ id: 13, displayName: 'Community Member' }] } })
  })

  it('validates the list type', async () => {
    getActiveMember.mockResolvedValue({ payload: { find: vi.fn() }, user })
    const response = (await GET(new NextRequest('http://localhost/api/v1/me/follows?type=all')) )!
    expect(response.status).toBe(422)
  })
})
