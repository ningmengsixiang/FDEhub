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
    expect((await GET(request('GET'), context)).status).toBe(401)
    expect((await PUT(request('PUT', JSON.stringify({ positionSeconds: 20 })), context)).status).toBe(401)
  })

  it('rejects invalid route identifiers', async () => {
    getActiveMember.mockResolvedValue(session())
    const response = await GET(request('GET'), { params: Promise.resolve({ courseId: '0', lessonId: '31' }) })
    expect(response.status).toBe(400)
  })

  it('rejects non-JSON writes and malformed progress payloads', async () => {
    getActiveMember.mockResolvedValue(session())
    expect((await PUT(request('PUT', 'x', 'text/plain'), context)).status).toBe(415)
    expect((await PUT(request('PUT', '{'), context)).status).toBe(400)
    expect((await PUT(request('PUT', JSON.stringify({ positionSeconds: -1 })), context)).status).toBe(422)
    expect((await PUT(request('PUT', JSON.stringify({ positionSeconds: 1, progressPercent: 100 })), context)).status).toBe(422)
  })

  it('does not expose progress unless the member is enrolled', async () => {
    const findByID = vi.fn().mockResolvedValue({ status: 'published', isFree: true })
    const find = vi.fn().mockResolvedValue({ docs: [] })
    getActiveMember.mockResolvedValue(session({ findByID, find }))
    const response = await GET(request('GET'), context)
    expect(response.status).toBe(403)
    expect(findByID).toHaveBeenCalledWith(expect.objectContaining({ collection: 'courses', id: 12 }))
  })

  it('returns an empty progress snapshot for an enrolled member', async () => {
    const findByID = vi.fn().mockResolvedValue({ status: 'published', isFree: true })
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 1 }] })
      .mockResolvedValueOnce({ docs: [] })
    getActiveMember.mockResolvedValue(session({ findByID, find }))
    const response = await GET(request('GET'), context)
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { positionSeconds: 0, durationSeconds: 600, progressPercent: 0 } })
    expect(find).toHaveBeenLastCalledWith(expect.objectContaining({
      collection: 'lesson-progress',
      where: { and: [{ member: { equals: 7 } }, { course: { equals: 12 } }, { lesson: { equals: 31 } }] },
      user: { id: 7, collection: 'members', status: 'active' },
      overrideAccess: false,
    }))
  })

  it('rejects a lesson that belongs to another course', async () => {
    const findByID = vi.fn().mockResolvedValue({ status: 'published', isFree: true })
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 1 }] })
    getActiveMember.mockResolvedValue(session({ findByID, find }))
    const findLesson = vi.fn().mockResolvedValue({ id: 31, course: 99, status: 'published' })
    const payload = { findByID, find: vi.fn().mockResolvedValueOnce({ docs: [{ id: 1 }] }), findByID: vi.fn(), find: vi.fn() }
    // Course and enrollment are resolved before the lesson; the lesson lookup uses findByID.
    payload.findByID.mockResolvedValueOnce({ status: 'published', isFree: true }).mockResolvedValueOnce({ id: 31, course: 99, status: 'published' })
    payload.find.mockResolvedValue({ docs: [{ id: 1 }] })
    getActiveMember.mockResolvedValue(session(payload))
    const response = await GET(request('GET'), context)
    expect(response.status).toBe(404)
    expect(findLesson).not.toHaveBeenCalled()
  })
})
