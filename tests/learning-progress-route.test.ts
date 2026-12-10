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

import { GET, PUT } from '../src/app/api/v1/courses/[courseId]/lessons/[lessonId]/progress/route'

const context = { params: Promise.resolve({ courseId: '12', lessonId: '31' }) }
function request(method: string, body?: string, contentType = 'application/json') {
  return new NextRequest('http://localhost/api/v1/courses/12/lessons/31/progress', {
    method,
    headers: body === undefined ? {} : { 'content-type': contentType },
    body,
  })
}
function session(payload: Record<string, unknown> = {}, user = { id: 7, collection: 'members', status: 'active' }) {
  return { payload, user }
}

describe('learning progress route access and input validation', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('requires an active member for reads and writes', async () => {
    getActiveMember.mockResolvedValue(null)
    expect((await GET(request('GET'), context))!.status).toBe(401)
    expect((await PUT(request('PUT', JSON.stringify({ positionSeconds: 20 })), context))!.status).toBe(401)
  })

  it('rejects invalid route identifiers', async () => {
    getActiveMember.mockResolvedValue(session())
    const response = await GET(request('GET'), { params: Promise.resolve({ courseId: '0', lessonId: '31' }) })
    expect(response!.status).toBe(400)
  })

  it('rejects non-JSON writes and malformed progress payloads', async () => {
    getActiveMember.mockResolvedValue(session())
    expect((await PUT(request('PUT', 'x', 'text/plain'), context))!.status).toBe(415)
    expect((await PUT(request('PUT', '{'), context))!.status).toBe(400)
    expect((await PUT(request('PUT', JSON.stringify({ positionSeconds: -1 })), context))!.status).toBe(422)
    expect((await PUT(request('PUT', JSON.stringify({ positionSeconds: 1, progressPercent: 100 })), context))!.status).toBe(422)
  })

  it('does not expose progress unless the member is enrolled', async () => {
    const findByID = vi.fn().mockResolvedValue({ status: 'published', isFree: true })
    const find = vi.fn().mockResolvedValue({ docs: [] })
    getActiveMember.mockResolvedValue(session({ findByID, find }))
    const response = await GET(request('GET'), context)
    expect(response!.status).toBe(403)
    expect(findByID).toHaveBeenCalledWith(expect.objectContaining({ collection: 'courses', id: 12 }))
  })

  it('returns an empty progress snapshot for an enrolled member', async () => {
    const findByID = vi.fn()
      .mockResolvedValueOnce({ status: 'published', isFree: true })
      .mockResolvedValueOnce({ id: 31, course: 12, status: 'published', durationSeconds: 600 })
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 1 }] })
      .mockResolvedValueOnce({ docs: [] })
    getActiveMember.mockResolvedValue(session({ findByID, find }))
    const response = await GET(request('GET'), context)
    expect(response!.status).toBe(200)
    expect(await response!.json()).toMatchObject({ data: { positionSeconds: 0, durationSeconds: 600, progressPercent: 0 } })
    expect(find).toHaveBeenLastCalledWith(expect.objectContaining({
      collection: 'lesson-progress',
      where: { and: [{ member: { equals: 7 } }, { course: { equals: 12 } }, { lesson: { equals: 31 } }] },
      user: { id: 7, collection: 'members', status: 'active' },
      overrideAccess: false,
    }))
  })

  it('rejects a lesson that belongs to another course', async () => {
    const findByID = vi.fn()
      .mockResolvedValueOnce({ status: 'published', isFree: true })
      .mockResolvedValueOnce({ id: 31, course: 99, status: 'published' })
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 1 }] })
    getActiveMember.mockResolvedValue(session({ findByID, find }))
    const response = await GET(request('GET'), context)
    expect(response!.status).toBe(404)
    expect(findByID).toHaveBeenCalledTimes(2)
  })
  it('recalculates progress from trusted lesson duration and completes the course at 90 percent', async () => {
    const findByID = vi.fn()
      .mockResolvedValueOnce({ status: 'published', isFree: true })
      .mockResolvedValueOnce({ id: 31, course: 12, status: 'published', lessonType: 'video', durationSeconds: 100 })
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 1, status: 'active' }] })
      .mockResolvedValueOnce({ docs: [{ id: 9 }] })
      .mockResolvedValueOnce({ docs: [{ id: 31 }] })
      .mockResolvedValueOnce({ docs: [{ lesson: 31, progressPercent: 90, completedAt: '2026-12-10T00:00:00.000Z' }] })
      .mockResolvedValueOnce({ docs: [{ id: 1, status: 'active' }] })
    const update = vi.fn()
      .mockResolvedValueOnce({ positionSeconds: 90, durationSeconds: 100, progressPercent: 90, completedAt: '2026-12-10T00:00:00.000Z', lastViewedAt: '2026-12-10T00:00:00.000Z' })
      .mockResolvedValueOnce({ id: 1, status: 'completed' })
    getActiveMember.mockResolvedValue(session({ findByID, find, update }))

    const response = await PUT(request('PUT', JSON.stringify({ positionSeconds: 90 })), context)
    expect(response!.status).toBe(200)
    expect(await response!.json()).toMatchObject({ data: { positionSeconds: 90, durationSeconds: 100, progressPercent: 90, courseCompleted: true } })
    expect(update).toHaveBeenNthCalledWith(1, expect.objectContaining({ collection: 'lesson-progress', data: { positionSeconds: 90 }, user: { id: 7, collection: 'members', status: 'active' }, overrideAccess: false }))
    expect(update).toHaveBeenNthCalledWith(2, expect.objectContaining({ collection: 'course-enrollments', data: { status: 'completed', completedAt: expect.any(String) }, overrideAccess: true }))
  })

  it('rejects playback progress writes for article and external lessons', async () => {
    const findByID = vi.fn()
      .mockResolvedValueOnce({ status: 'published', isFree: true })
      .mockResolvedValueOnce({ id: 31, course: 12, status: 'published', lessonType: 'article', durationSeconds: 0 })
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 1, status: 'active' }] })
    const update = vi.fn()
    const create = vi.fn()
    getActiveMember.mockResolvedValue(session({ findByID, find, update, create }))
    const response = await PUT(request('PUT', JSON.stringify({ positionSeconds: 60 })), context)
    expect(response!.status).toBe(422)
    expect(create).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })
})
