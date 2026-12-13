import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember } = vi.hoisted(() => ({ getActiveMember: vi.fn() }))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/api-response', () => ({
  apiFailure: (_headers: Headers, status: number, code: string, message: string) =>
    Response.json({ error: { code, message } }, { status }),
  apiSuccess: (_headers: Headers, data: unknown, status = 200) =>
    Response.json({ data }, { status }),
}))

import { GET, PATCH, POST } from '../src/app/api/v1/me/lessons/[lessonId]/progress/route'

const user = { id: 7, collection: 'members', status: 'active' }
const request = (progressPercent: number) => new NextRequest('http://localhost/api/v1/me/lessons/201/progress', {
  method: 'PATCH', body: JSON.stringify({ progressPercent }),
})

describe('PATCH member lesson progress', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('requires an active member session', async () => {
    getActiveMember.mockResolvedValue(null)
    const response = await PATCH(request(50), { params: Promise.resolve({ lessonId: '201' }) })
    expect(response.status).toBe(401)
  })

  it('requires enrollment before accepting progress writes', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 201, course: 12, status: 'published' }] })
      .mockResolvedValueOnce({ docs: [{ id: 12, status: 'published', priceType: 'free' }] })
      .mockResolvedValueOnce({ docs: [] })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })
    const response = await PATCH(request(50), { params: Promise.resolve({ lessonId: '201' }) })
    expect(response.status).toBe(403)
    expect(create).not.toHaveBeenCalled()
  })

  it('upserts progress for an enrolled member and computes course completion', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 201, course: 12, status: 'published' }] })
      .mockResolvedValueOnce({ docs: [{ id: 12, status: 'published', priceType: 'free' }] })
      .mockResolvedValueOnce({ docs: [{ id: 90, status: 'active', completedAt: null }] })
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ docs: [{ id: 201 }, { id: 202 }] })
      .mockResolvedValueOnce({ docs: [{ lesson: 201, progressPercent: 100, completedAt: '2026-12-13T00:00:00.000Z' }] })
    const create = vi.fn().mockResolvedValue({ id: 301, progressPercent: 100 })
    const update = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create, update }, user })
    const response = await PATCH(request(100), { params: Promise.resolve({ lessonId: '201' }) })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      data: { progress: { id: 301 }, courseProgress: { totalLessons: 2, completedLessons: 1, progressPercent: 50, completed: false } },
    })
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'lesson-progress',
      data: expect.objectContaining({ member: 7, course: 12, lesson: 201, progressPercent: 100 }),
      overrideAccess: true,
    }))
    expect(update).not.toHaveBeenCalled()
  })
})


describe('GET member lesson progress', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('requires an active member session', async () => {
    getActiveMember.mockResolvedValue(null)
    const response = await GET(new NextRequest('http://localhost/api/v1/me/lessons/201/progress'), { params: Promise.resolve({ lessonId: '201' }) })
    expect(response.status).toBe(401)
  })

  it('returns the persisted completion state for an enrolled member', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 201, course: 12, status: 'published' }] })
      .mockResolvedValueOnce({ docs: [{ id: 12, status: 'published', priceType: 'free' }] })
      .mockResolvedValueOnce({ docs: [{ id: 90, status: 'completed' }] })
      .mockResolvedValueOnce({ docs: [{ progressPercent: 100, completedAt: '2026-12-13T00:00:00.000Z', lastViewedAt: '2026-12-13T01:00:00.000Z' }] })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    const response = await GET(new NextRequest('http://localhost/api/v1/me/lessons/201/progress'), { params: Promise.resolve({ lessonId: '201' }) })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      data: { progress: { progressPercent: 100, completed: true, completedAt: '2026-12-13T00:00:00.000Z' } },
    })
  })

  it('does not expose progress before enrollment', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 201, course: 12, status: 'published' }] })
      .mockResolvedValueOnce({ docs: [{ id: 12, status: 'published', priceType: 'free' }] })
      .mockResolvedValueOnce({ docs: [] })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    const response = await GET(new NextRequest('http://localhost/api/v1/me/lessons/201/progress'), { params: Promise.resolve({ lessonId: '201' }) })
    expect(response.status).toBe(403)
  })
})


describe('POST member lesson view tracking', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('records the last viewed time without resetting existing progress', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 201, course: 12, status: 'published' }] })
      .mockResolvedValueOnce({ docs: [{ id: 12, status: 'published', priceType: 'free' }] })
      .mockResolvedValueOnce({ docs: [{ id: 90, status: 'active' }] })
      .mockResolvedValueOnce({ docs: [{ id: 301, progressPercent: 65, completedAt: null }] })
    const update = vi.fn().mockResolvedValue({ id: 301, progressPercent: 65 })
    getActiveMember.mockResolvedValue({ payload: { find, update }, user })
    const response = await POST(new NextRequest('http://localhost/api/v1/me/lessons/201/progress', { method: 'POST' }), { params: Promise.resolve({ lessonId: '201' }) })
    expect(response.status).toBe(200)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'lesson-progress',
      id: 301,
      data: expect.objectContaining({ progressPercent: 65, lesson: 201, member: 7, course: 12 }),
      overrideAccess: true,
    }))
  })
})
