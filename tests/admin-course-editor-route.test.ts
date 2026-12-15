import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getPayloadClient } = vi.hoisted(() => ({ getPayloadClient: vi.fn() }))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))

import { PATCH } from '../src/app/api/v1/admin/courses/[courseId]/route'

const author = { id: 3, collection: 'users', role: 'author' }
const context = { params: Promise.resolve({ courseId: '12' }) }
const makeRequest = (body: unknown) => new NextRequest('http://localhost/api/v1/admin/courses/12', {
  method: 'PATCH',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
  it('blocks deleting a lesson when learner progress exists', async () => {
    const findByID = vi.fn()
      .mockResolvedValueOnce({ id: 12, title: 'Course A' })
      .mockResolvedValueOnce({ id: 501, course: 12, title: 'Started lesson' })
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 9001, lesson: 501 }] })
    const update = vi.fn()
    const del = vi.fn()
    getPayloadClient.mockResolvedValue({
      auth: vi.fn().mockResolvedValue({ user: { id: 8, collection: 'users', role: 'editor' } }),
      findByID, find, update, delete: del, create: vi.fn(),
    })
    const response = await PATCH(makeRequest({
      course: { title: 'Course A', slug: 'course-a', summary: 'A course', status: 'draft' },
      sections: [], lessons: [], deletedLessonIds: [501],
    }), context)
    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({ error: { message: '该课时已有学员学习记录，不能直接删除。请先将课时下架并保留学习档案。' } })
    expect(update).not.toHaveBeenCalled()
    expect(del).not.toHaveBeenCalled()
  })

  it('does not clear an existing cover when coverImageId is omitted', async () => {
    const findByID = vi.fn().mockResolvedValueOnce({ id: 12, title: 'Course A' })
    const update = vi.fn().mockResolvedValue({ id: 12, status: 'draft' })
    getPayloadClient.mockResolvedValue({
      auth: vi.fn().mockResolvedValue({ user: author }),
      findByID, update, create: vi.fn(),
    })
    const response = await PATCH(makeRequest({
      course: { title: 'Course A', slug: 'course-a', summary: 'A course', status: 'draft' },
      sections: [], lessons: [],
    }), context)
    expect(response.status).toBe(200)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.not.objectContaining({ coverImage: null }),
    }))
  })

})

describe('admin course editor API', () => {
  beforeEach(() => getPayloadClient.mockReset())

  it('rejects editing a section that belongs to another course', async () => {
    const findByID = vi.fn()
      .mockResolvedValueOnce({ id: 12, title: 'Course A' })
      .mockResolvedValueOnce({ id: 88, course: 99, title: 'Foreign section' })
    const update = vi.fn()
    const create = vi.fn()
    getPayloadClient.mockResolvedValue({
      auth: vi.fn().mockResolvedValue({ user: author }),
      findByID,
      update,
      create,
    })

    const response = await PATCH(makeRequest({
      course: { title: 'Course A', slug: 'course-a', summary: 'A course', status: 'draft' },
      sections: [{ id: 88, title: 'Hijack', sortOrder: 1 }],
      lessons: [],
    }), context)

    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ error: { message: '章节不属于当前课程，已拒绝修改。' } })
    expect(update).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects editing a lesson that belongs to another course', async () => {
    const findByID = vi.fn()
      .mockResolvedValueOnce({ id: 12, title: 'Course A' })
      .mockResolvedValueOnce({ id: 88, course: 12, title: 'Owned section' })
      .mockResolvedValueOnce({ id: 501, course: 99, title: 'Foreign lesson' })
    const update = vi.fn()
    const create = vi.fn()
    getPayloadClient.mockResolvedValue({
      auth: vi.fn().mockResolvedValue({ user: author }),
      findByID,
      update,
      create,
    })

    const response = await PATCH(makeRequest({
      course: { title: 'Course A', slug: 'course-a', summary: 'A course', status: 'draft' },
      sections: [{ id: 88, title: 'Owned section', sortOrder: 1 }],
      lessons: [{ id: 501, sectionIndex: 0, title: 'Hijack', lessonType: 'article', articleText: 'text', sortOrder: 1 }],
    }), context)

    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ error: { message: '课时不属于当前课程，已拒绝修改。' } })
    expect(update).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects unsafe video URLs before writing any course content', async () => {
    const findByID = vi.fn().mockResolvedValueOnce({ id: 12, title: 'Course A' })
    const update = vi.fn()
    const create = vi.fn()
    getPayloadClient.mockResolvedValue({
      auth: vi.fn().mockResolvedValue({ user: author }),
      findByID,
      update,
      create,
    })

    const response = await PATCH(makeRequest({
      course: { title: 'Course A', slug: 'course-a', summary: 'A course', status: 'draft' },
      sections: [{ title: 'Chapter 1', sortOrder: 1 }],
      lessons: [{ sectionIndex: 0, title: 'Unsafe', lessonType: 'video', videoUrl: 'javascript:alert(1)', sortOrder: 1 }],
    }), context)

    expect(response.status).toBe(422)
    expect(await response.json()).toMatchObject({ error: { message: '视频课时必须填写有效的 HTTP/HTTPS 地址。' } })
    expect(update).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
  })

  it('allows an author to attach their own private cover while keeping it unapproved', async () => {
    const findByID = vi.fn()
      .mockResolvedValueOnce({ id: 12, title: 'Course A' })
      .mockResolvedValueOnce({ id: 700, uploadedBy: 3, isPublic: false, scanStatus: 'pending' })
    const update = vi.fn().mockResolvedValue({ id: 12, status: 'draft' })
    getPayloadClient.mockResolvedValue({
      auth: vi.fn().mockResolvedValue({ user: author }),
      findByID,
      update,
      create: vi.fn(),
    })

    const response = await PATCH(makeRequest({
      course: { title: 'Course A', slug: 'course-a', summary: 'A course', status: 'draft', coverImageId: '700' },
      sections: [],
      lessons: [],
    }), context)

    expect(response.status).toBe(200)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'courses',
      data: expect.objectContaining({ coverImage: 700, priceType: 'free' }),
    }))
  })

  it('rejects attaching another users private cover', async () => {
    const findByID = vi.fn()
      .mockResolvedValueOnce({ id: 12, title: 'Course A' })
      .mockResolvedValueOnce({ id: 700, uploadedBy: 99, isPublic: false, scanStatus: 'pending' })
    const update = vi.fn()
    getPayloadClient.mockResolvedValue({
      auth: vi.fn().mockResolvedValue({ user: author }),
      findByID,
      update,
      create: vi.fn(),
    })

    const response = await PATCH(makeRequest({
      course: { title: 'Course A', slug: 'course-a', summary: 'A course', status: 'draft', coverImageId: '700' },
      sections: [],
      lessons: [],
    }), context)

    expect(response.status).toBe(403)
    expect(update).not.toHaveBeenCalled()
  })
})
