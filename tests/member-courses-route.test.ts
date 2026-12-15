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

import { GET, POST } from '../src/app/api/v1/me/courses/route'

const user = { id: 7, collection: 'members', status: 'active' }
const request = () => new NextRequest('http://localhost/api/v1/me/courses')

describe('GET member course history', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('requires an active member session', async () => {
    getActiveMember.mockResolvedValue(null)
    const response = await GET(request())
    expect(response.status).toBe(401)
  })

  it('returns an empty list without issuing secondary queries when the member has no enrollments', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [] })
    getActiveMember.mockResolvedValue({ payload: { find }, user })
    const response = await GET(request())
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { items: [] } })
    expect(find).toHaveBeenCalledTimes(1)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'course-enrollments',
      where: { member: { equals: 7 } },
      overrideAccess: false,
      user,
    }))
  })

  it('aggregates only the current member progress across published free courses', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({
        docs: [
          { id: 90, course: 12, status: 'active', enrolledAt: '2026-12-01T00:00:00.000Z', completedAt: null },
          { id: 91, course: 99, status: 'active', enrolledAt: '2026-12-02T00:00:00.000Z', completedAt: null },
        ],
      })
      .mockResolvedValueOnce({
        docs: [{
          id: 12, title: 'FDE Foundations', slug: 'fde-foundations',
          summary: 'Start here.', level: 'beginner', instructorName: 'FDE Team',
          durationMinutes: 90,
          coverImage: { url: 'https://cdn.example/cover.jpg', isPublic: true, scanStatus: 'clean' },
        }],
      })
      .mockResolvedValueOnce({
        docs: [
          { id: 201, course: 12, title: '课程导览', status: 'published' },
          { id: 202, course: 12, title: '需求分析', status: 'published' },
          { id: 203, course: 12, title: '交付实践', status: 'published' },
        ],
      })
      .mockResolvedValueOnce({
        docs: [
          { course: 12, lesson: 201, progressPercent: 100, completedAt: '2026-12-03T00:00:00.000Z', lastViewedAt: '2026-12-03T00:00:00.000Z' },
          { course: 12, lesson: 202, progressPercent: 90, completedAt: null, lastViewedAt: '2026-12-04T00:00:00.000Z' },
          { course: 12, lesson: 203, progressPercent: 30, completedAt: null, lastViewedAt: '2026-12-05T00:00:00.000Z', lastPositionSeconds: 185 },
          { course: 99, lesson: 999, progressPercent: 100, completedAt: '2026-12-03T00:00:00.000Z' },
        ],
      })
    getActiveMember.mockResolvedValue({ payload: { find }, user })

    const response = await GET(request())
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.data.items).toHaveLength(1)
    expect(body.data.items[0]).toMatchObject({
      enrollmentId: 90,
      status: 'active',
      course: {
        id: 12,
        title: 'FDE Foundations',
        coverImageUrl: 'https://cdn.example/cover.jpg',
      },
      totalLessons: 3,
      completedLessons: 2,
      progressPercent: 67,
      lastViewedAt: '2026-12-05T00:00:00.000Z',
      lastViewedLessonId: 203,
      lastViewedLessonTitle: '交付实践',
      lastPositionSeconds: 185,
    })
    expect(find).toHaveBeenNthCalledWith(4, expect.objectContaining({
      collection: 'lesson-progress',
      where: { and: [{ member: { equals: 7 } }, { course: { in: [12, 99] } }] },
      overrideAccess: false,
      user,
    }))
  })

  it('does not expose a course cover unless it is public and security-reviewed', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 90, course: 12, status: 'active' }] })
      .mockResolvedValueOnce({ docs: [{
        id: 12, title: 'Private cover', slug: 'private-cover', summary: 'Summary.',
        coverImage: { url: 'https://cdn.example/private.jpg', isPublic: false, scanStatus: 'clean' },
      }] })
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ docs: [] })
    getActiveMember.mockResolvedValue({ payload: { find }, user })

    const response = await GET(request())
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.data.items[0].course).not.toHaveProperty('coverImageUrl')
  })
})


describe('POST member course enrollment', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('requires an active member session', async () => {
    getActiveMember.mockResolvedValue(null)
    const response = await POST(new NextRequest('http://localhost/api/v1/me/courses', {
      method: 'POST', body: JSON.stringify({ courseId: 12 }),
    }))
    expect(response.status).toBe(401)
  })

  it('creates a free published course enrollment for the authenticated member', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 12, status: 'published', priceType: 'free' }] })
      .mockResolvedValueOnce({ docs: [] })
    const create = vi.fn().mockResolvedValue({ id: 90, member: 7, course: 12, status: 'active' })
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })
    const response = await POST(new NextRequest('http://localhost/api/v1/me/courses', {
      method: 'POST', body: JSON.stringify({ courseId: 12 }),
    }))
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ data: { enrollment: { id: 90 }, alreadyEnrolled: false } })
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'course-enrollments',
      data: expect.objectContaining({ member: 7, course: 12, status: 'active' }),
      overrideAccess: true,
    }))
  })

  it('returns the existing enrollment without creating a duplicate', async () => {
    const existing = { id: 90, member: 7, course: 12, status: 'active' }
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 12, status: 'published', priceType: 'free' }] })
      .mockResolvedValueOnce({ docs: [existing] })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { find, create }, user })
    const response = await POST(new NextRequest('http://localhost/api/v1/me/courses', {
      method: 'POST', body: JSON.stringify({ courseId: 12 }),
    }))
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { enrollment: existing, alreadyEnrolled: true } })
    expect(create).not.toHaveBeenCalled()
  })
})
