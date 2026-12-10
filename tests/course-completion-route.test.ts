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

import { POST } from '../src/app/api/v1/courses/[courseId]/lessons/[lessonId]/complete/route'

const context = { params: Promise.resolve({ courseId: '12', lessonId: '31' }) }
const request = () => new NextRequest('http://localhost/api/v1/courses/12/lessons/31/complete', { method: 'POST' })
const activeUser = { id: 7, collection: 'members', status: 'active' }

describe('POST non-video lesson completion', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('requires an active member', async () => {
    getActiveMember.mockResolvedValue(null)
    const response = await POST(request(), context)
    expect(response.status).toBe(401)
  })

  it('rejects video completion outside the playback progress route', async () => {
    const findByID = vi.fn()
      .mockResolvedValueOnce({ status: 'published', isFree: true })
      .mockResolvedValueOnce({ id: 31, course: 12, status: 'published', lessonType: 'video' })
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 4, status: 'active' }] })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({ payload: { findByID, find, create }, user: activeUser })

    const response = await POST(request(), context)

    expect(response.status).toBe(422)
    expect(create).not.toHaveBeenCalled()
  })

  it('marks a published article complete using server-owned fields and completes the course', async () => {
    const findByID = vi.fn()
      .mockResolvedValueOnce({ status: 'published', isFree: true })
      .mockResolvedValueOnce({ id: 31, course: 12, status: 'published', lessonType: 'article', durationSeconds: 0 })
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 4, status: 'active' }] })
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ docs: [{ id: 31 }] })
      .mockResolvedValueOnce({ docs: [{ lesson: 31, progressPercent: 100, completedAt: '2026-12-10T00:00:00.000Z' }] })
      .mockResolvedValueOnce({ docs: [{ id: 4, status: 'active' }] })
    const create = vi.fn().mockResolvedValue({
      positionSeconds: 0,
      durationSeconds: 0,
      progressPercent: 100,
      completedAt: '2026-12-10T00:00:00.000Z',
      lastViewedAt: '2026-12-10T00:00:00.000Z',
    })
    const update = vi.fn().mockResolvedValue({ id: 4, status: 'completed' })
    getActiveMember.mockResolvedValue({ payload: { findByID, find, create, update }, user: activeUser })

    const response = await POST(request(), context)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { progressPercent: 100, courseCompleted: true } })
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'lesson-progress',
      data: expect.objectContaining({
        member: 7,
        course: 12,
        lesson: 31,
        progressPercent: 100,
        completedAt: expect.any(String),
      }),
      overrideAccess: true,
    }))
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'course-enrollments',
      data: { status: 'completed', completedAt: expect.any(String) },
      overrideAccess: true,
    }))
  })
})
