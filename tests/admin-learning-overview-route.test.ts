import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getPayloadClient } = vi.hoisted(() => ({ getPayloadClient: vi.fn() }))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))

import { GET } from '../src/app/api/v1/admin/learning/overview/route'

const request = () => new NextRequest('http://localhost/api/v1/admin/learning/overview')

describe('GET admin learning operations overview', () => {
  beforeEach(() => getPayloadClient.mockReset())

  it('denies non-admin users', async () => {
    getPayloadClient.mockResolvedValue({ auth: vi.fn().mockResolvedValue({ user: { id: 4, collection: 'users', role: 'editor' } }) })
    const response = await GET(request())
    expect(response.status).toBe(403)
  })

  it('returns course, enrollment and completion summaries to administrators', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 12, title: 'FDE Foundations', slug: 'fde-foundations', status: 'published' }], totalDocs: 1 })
      .mockResolvedValueOnce({ docs: [
        { id: 1, course: 12, status: 'active' },
        { id: 2, course: 12, status: 'completed' },
      ], totalDocs: 2 })
      .mockResolvedValueOnce({ docs: [{ id: 201, course: 12 }, { id: 202, course: 12 }], totalDocs: 2 })
      .mockResolvedValueOnce({ docs: [{ id: 301, course: 12 }, { id: 302, course: 12 }], totalDocs: 2 })
    getPayloadClient.mockResolvedValue({
      auth: vi.fn().mockResolvedValue({ user: { id: 1, collection: 'users', role: 'admin' } }),
      find,
    })
    const response = await GET(request())
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      data: {
        totals: {
          courses: 1, publishedCourses: 1, enrollments: 2,
          activeEnrollments: 1, completedEnrollments: 1, lessons: 2, progressRecords: 2,
        },
        courses: [{
          id: 12, title: 'FDE Foundations', lessonCount: 2,
          enrollmentCount: 2, activeEnrollmentCount: 1,
          completedEnrollmentCount: 1, completionRate: 50,
        }],
      },
    })
  })
})
