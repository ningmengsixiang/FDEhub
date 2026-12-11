import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getPayloadClient, getActiveMember } = vi.hoisted(() => ({
  getPayloadClient: vi.fn(),
  getActiveMember: vi.fn(),
}))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))
vi.mock('@/server/member-session', () => ({ getActiveMember }))
vi.mock('@/server/api-response', () => ({
  apiFailure: (_headers: Headers, status: number, code: string, message: string) =>
    Response.json({ error: { code, message } }, { status }),
  apiSuccess: (_headers: Headers, data: unknown, status = 200) =>
    Response.json({ data }, { status }),
}))

import { GET } from '../src/app/api/v1/courses/[courseId]/route'

const context = { params: Promise.resolve({ courseId: '12' }) }
const course = {
  id: 12,
  title: 'FDE Foundations',
  slug: 'fde-foundations',
  summary: 'Learn FDE delivery.',
  status: 'published',
  isFree: true,
}

function request() {
  return new NextRequest('http://localhost/api/v1/courses/12')
}

function coursePayload(find: ReturnType<typeof vi.fn>, findByID = vi.fn().mockResolvedValue(course)) {
  return { find, findByID }
}

describe('GET course detail visibility', () => {
  beforeEach(() => {
    getPayloadClient.mockReset()
    getActiveMember.mockReset()
    getActiveMember.mockResolvedValue(null)
  })

  it('does not reveal unpublished courses', async () => {
    const find = vi.fn()
    const payload = coursePayload(find, vi.fn().mockResolvedValue({ ...course, status: 'draft' }))
    getPayloadClient.mockResolvedValue(payload)

    const response = await GET(request(), context)

    expect(response.status).toBe(404)
    expect(find).not.toHaveBeenCalled()
  })

  it('exposes only preview lesson content to visitors and hides empty sections', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({
        docs: [
          { id: 101, title: 'Preview section', sortOrder: 1 },
          { id: 102, title: 'Locked section', sortOrder: 2 },
          { id: 103, title: 'Empty unpublished section', sortOrder: 3 },
        ],
      })
      .mockResolvedValueOnce({
        docs: [
          {
            id: 201, section: 101, title: 'Preview lesson', lessonType: 'video',
            durationSeconds: 120, isPreview: true,
            videoAsset: { id: 501, url: '/media/preview.mp4' },
          },
          {
            id: 202, section: 102, title: 'Members only lesson', lessonType: 'article',
            durationSeconds: 300, isPreview: false,
            articleBody: { root: { children: [{ type: 'text', text: 'secret lesson body' }] } },
            externalUrl: null,
          },
        ],
      })
    const payload = coursePayload(find)
    getPayloadClient.mockResolvedValue(payload)

    const response = await GET(request(), context)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.data.enrolled).toBe(false)
    expect(body.data.sections.map((item: { id: number }) => item.id)).toEqual([101, 102])
    expect(body.data.lessons[0].videoAsset).toEqual({ id: 501, url: '/media/preview.mp4' })
    expect(body.data.lessons[1]).not.toHaveProperty('articleBody')
    expect(body.data.lessons[1]).not.toHaveProperty('externalUrl')
  })

  it('returns protected lesson content to a member enrolled in the course', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [{ id: 101, title: 'Section', sortOrder: 1 }] })
      .mockResolvedValueOnce({
        docs: [{
          id: 202, section: 101, title: 'Members only lesson', lessonType: 'article',
          durationSeconds: 300, isPreview: false,
          articleBody: { root: { children: [{ type: 'text', text: 'member lesson body' }] } },
        }],
      })
      .mockResolvedValueOnce({ docs: [{ id: 700, status: 'active' }] })
    const payload = coursePayload(find)
    getPayloadClient.mockResolvedValue(payload)
    getActiveMember.mockResolvedValue({
      payload,
      user: { id: 7, collection: 'members', status: 'active' },
    })

    const response = await GET(request(), context)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.data.enrolled).toBe(true)
    expect(body.data.lessons[0].articleBody).toEqual({
      root: { children: [{ type: 'text', text: 'member lesson body' }] },
    })
    expect(find).toHaveBeenNthCalledWith(3, expect.objectContaining({
      collection: 'course-enrollments',
      where: { and: [{ member: { equals: 7 } }, { course: { equals: 12 } }] },
      limit: 1,
      overrideAccess: true,
    }))
  })
})
