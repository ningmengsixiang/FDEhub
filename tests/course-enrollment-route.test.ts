import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getActiveMember } = vi.hoisted(() => ({ getActiveMember: vi.fn() }))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/api-response', () => ({
  apiFailure: (headers: Headers, status: number, code: string, message: string) =>
    Response.json({ error: { code, message } }, { status }),
  apiSuccess: (headers: Headers, data: unknown, status = 200) =>
    Response.json({ data }, { status }),
}))

import { POST } from '../src/app/api/v1/courses/[courseId]/enroll/route'

function request() {
  return new NextRequest('http://localhost/api/v1/courses/12/enroll', { method: 'POST' })
}
const context = { params: Promise.resolve({ courseId: '12' }) }

describe('POST course enrollment route', () => {
  beforeEach(() => getActiveMember.mockReset())

  it('rejects requests without an active member session', async () => {
    getActiveMember.mockResolvedValue(null)
    const response = await POST(request(), context)
    expect(response.status).toBe(401)
    expect(await response.json()).toMatchObject({ error: { code: 'AUTH_REQUIRED' } })
  })

  it('returns the existing enrollment without creating a duplicate', async () => {
    const findByID = vi.fn().mockResolvedValue({ status: 'published', isFree: true })
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 44, status: 'active' }] })
    const create = vi.fn()
    getActiveMember.mockResolvedValue({
      payload: { findByID, find, create },
      user: { id: 7, collection: 'members', status: 'active' },
    })

    const response = await POST(request(), context)
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ data: { enrollmentId: 44, alreadyEnrolled: true } })
    expect(create).not.toHaveBeenCalled()
  })

  it('creates one enrollment for a published free course', async () => {
    const findByID = vi.fn().mockResolvedValue({ status: 'published', isFree: true })
    const find = vi.fn().mockResolvedValue({ docs: [] })
    const create = vi.fn().mockResolvedValue({ id: 45, status: 'active' })
    getActiveMember.mockResolvedValue({
      payload: { findByID, find, create },
      user: { id: 7, collection: 'members', status: 'active' },
    })

    const response = await POST(request(), context)
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ data: { enrollmentId: 45, alreadyEnrolled: false } })
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'course-enrollments',
      data: { member: 7, course: 12, status: 'active', enrolledAt: expect.any(String) },
    }))
  })

  it('does not enroll in an unpublished course', async () => {
    const findByID = vi.fn().mockResolvedValue({ status: 'draft', isFree: true })
    const find = vi.fn()
    getActiveMember.mockResolvedValue({
      payload: { findByID, find, create: vi.fn() },
      user: { id: 7, collection: 'members', status: 'active' },
    })

    const response = await POST(request(), context)
    expect(response.status).toBe(404)
    expect(find).not.toHaveBeenCalled()
  })
})
