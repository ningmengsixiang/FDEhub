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

import { DELETE, GET, POST } from '../src/app/api/v1/community/members/[memberId]/follow/route'

const user = { id: 7, collection: 'members', status: 'active' }
const target = { id: 12, displayName: 'FDE Engineer', jobTitle: 'Forward Deployed Engineer', bio: 'Builds AI systems.', status: 'active' }
const context = (memberId = '12') => ({ params: Promise.resolve({ memberId }) })
const request = (method: string, origin?: string) => new NextRequest('http://localhost/api/v1/community/members/12/follow', {
  method,
  headers: origin ? { origin } : {},
})

describe('member follow routes', () => {
  beforeEach(() => {
    getActiveMember.mockReset()
    getPayloadClient.mockReset()
    checkRateLimit.mockClear()
  })

  it('returns a safe public profile and follower/following counts', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [target] })
      .mockResolvedValueOnce({ totalDocs: 42 })
      .mockResolvedValueOnce({ totalDocs: 18 })
      .mockResolvedValueOnce({ docs: [{ id: 90 }] })
    getActiveMember.mockResolvedValue({ payload: { find }, user })

    const response = (await GET(request('GET'), context()))!
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(result.data).toMatchObject({
      member: { id: 12, displayName: 'FDE Engineer', jobTitle: 'Forward Deployed Engineer' },
      followerCount: 42,
      followingCount: 18,
      following: true,
      isSelf: false,
    })
    expect(result.data.member).not.toHaveProperty('email')
    expect(find).toHaveBeenNthCalledWith(1, expect.objectContaining({
      collection: 'members',
      where: { and: [{ id: { equals: 12 } }, { status: { equals: 'active' } }] },
      overrideAccess: true,
    }))
  })

  it('allows anonymous visitors to read safe public profile information', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [target] })
      .mockResolvedValueOnce({ totalDocs: 4 })
      .mockResolvedValueOnce({ totalDocs: 2 })
    getActiveMember.mockResolvedValue(null)
    getPayloadClient.mockResolvedValue({ find })

    const response = (await GET(request('GET'), context()))!
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { followerCount: 4, followingCount: 2, following: false } })
  })

  it('requires authentication and rejects self-follow', async () => {
    getActiveMember.mockResolvedValue(null)
    expect((await POST(request('POST'), context()))!.status).toBe(401)

    getActiveMember.mockResolvedValue({ payload: { find: vi.fn() }, user })
    expect((await POST(request('POST'), context('7')) )!.status).toBe(422)
  })

  it('creates a follow using the authenticated member ID', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [target] })
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ totalDocs: 1 })
      .mockResolvedValueOnce({ totalDocs: 6 })
    const create = vi.fn().mockResolvedValue({ id: 44 })
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })

    const response = (await POST(request('POST', 'http://localhost'), context()))!
    const result = await response.json()

    expect(response.status).toBe(200)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'member-follows',
      data: { follower: 7, followed: 12 },
      overrideAccess: true,
    }))
    expect(result.data).toMatchObject({ following: true, alreadyFollowing: false, followerCount: 1, followingCount: 6 })
  })

  it('is idempotent for an existing follow', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [target] })
      .mockResolvedValueOnce({ docs: [{ id: 44 }] })
      .mockResolvedValueOnce({ totalDocs: 1 })
      .mockResolvedValueOnce({ totalDocs: 6 })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })

    const response = (await POST(request('POST'), context()))!
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { following: true, alreadyFollowing: true } })
    expect(create).not.toHaveBeenCalled()
  })

  it('does not follow a suspended or missing member', async () => {
    const find = vi.fn().mockResolvedValueOnce({ docs: [] })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })
    const response = (await POST(request('POST'), context()))!
    expect(response.status).toBe(404)
    expect(create).not.toHaveBeenCalled()
  })

  it('unfollows only the relationship owned by the current member', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 44 }] })
      .mockResolvedValueOnce({ totalDocs: 3 })
      .mockResolvedValueOnce({ totalDocs: 6 })
    const remove = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, delete: remove }, user })

    const response = (await DELETE(request('DELETE'), context()))!
    expect(response.status).toBe(200)
    expect(find).toHaveBeenNthCalledWith(1, expect.objectContaining({
      collection: 'member-follows',
      where: { and: [
        { follower: { equals: 7 } },
        { followed: { equals: 12 } },
      ] },
      overrideAccess: true,
    }))
    expect(remove).toHaveBeenCalledWith({ collection: 'member-follows', id: 44, overrideAccess: true })
    expect(await response.json()).toMatchObject({ data: { following: false, deleted: true, followerCount: 3 } })
  })

  it('rejects cross-origin follow writes', async () => {
    getActiveMember.mockResolvedValue({ payload: { find: vi.fn() }, user })
    const response = (await POST(request('POST', 'https://evil.example'), context()))!
    expect(response.status).toBe(403)
  })
})
