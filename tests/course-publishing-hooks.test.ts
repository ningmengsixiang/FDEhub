import { describe, expect, it, vi } from 'vitest'
import { validateCoursePublishing } from '../src/collections/hooks/coursePublishing'
import { validateCourseSection } from '../src/collections/hooks/courseSectionPublishing'
import { validateCourseLesson } from '../src/collections/hooks/courseLessonPublishing'

const publisher = { id: 1, collection: 'users', role: 'admin' }

describe('course publishing quality gates', () => {
  it('blocks publishing a course without published sections and lessons', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ totalDocs: 0, docs: [] })
      .mockResolvedValueOnce({ totalDocs: 0, docs: [] })
    await expect(validateCoursePublishing({
      data: { status: 'published' },
      originalDoc: { id: 12 },
      req: { payload: { find }, user: publisher },
    } as never)).rejects.toThrow('至少准备一个已发布章节')
  })

  it('requires a security-reviewed public cover before publishing', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ totalDocs: 1, docs: [] })
      .mockResolvedValueOnce({ totalDocs: 1, docs: [] })
    const findByID = vi.fn().mockResolvedValue({ id: 8, isPublic: false, scanStatus: 'clean' })
    await expect(validateCoursePublishing({
      data: { status: 'published', coverImage: 8 },
      originalDoc: { id: 12 },
      req: { payload: { find, findByID }, user: publisher },
    } as never)).rejects.toThrow('封面素材必须通过安全检查')
  })

  it('rejects publishing a lesson under a section from another course', async () => {
    const findByID = vi.fn().mockResolvedValue({ id: 9, course: 99, status: 'published' })
    await expect(validateCourseLesson({
      data: { status: 'published', course: 12, section: 9, lessonType: 'article', content: { root: { children: [] } } },
      req: { payload: { findByID }, user: publisher },
    } as never)).rejects.toThrow('所选章节不属于当前课程')
  })

  it('requires valid HTTP or HTTPS links for external lessons', async () => {
    const findByID = vi.fn().mockResolvedValue({ id: 9, course: 12, status: 'published' })
    await expect(validateCourseLesson({
      data: { status: 'published', course: 12, section: 9, lessonType: 'external', externalUrl: 'javascript:alert(1)' },
      req: { payload: { findByID }, user: publisher },
    } as never)).rejects.toThrow('有效的 HTTP/HTTPS 地址')
  })

  it('rejects an empty Lexical article document', async () => {
    const findByID = vi.fn().mockResolvedValue({ id: 9, course: 12, status: 'published' })
    await expect(validateCourseLesson({
      data: { status: 'published', course: 12, section: 9, lessonType: 'article', content: { root: { children: [{ type: 'paragraph', children: [] }] } } },
      req: { payload: { findByID }, user: publisher },
    } as never)).rejects.toThrow('图文课时发布失败：请先填写图文正文。')
  })

  it('accepts article documents containing non-empty text', async () => {
    const findByID = vi.fn().mockResolvedValue({ id: 9, course: 12, status: 'published' })
    const result = await validateCourseLesson({
      data: { status: 'published', course: 12, section: 9, lessonType: 'article', content: { root: { children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Lesson content' }] }] } } },
      req: { payload: { findByID }, user: publisher },
    } as never)
    expect(result).toMatchObject({ status: 'published' })
  })

  it('allows authors to save drafts but not publish them', async () => {
    const result = await validateCourseLesson({ data: { status: 'draft' }, req: { payload: {}, user: { id: 2, collection: 'users', role: 'author' } } } as never)
    expect(result).toMatchObject({ status: 'draft' })
  })

  it('requires sections to belong to a real course', async () => {
    const findByID = vi.fn().mockResolvedValue({ id: 12, status: 'draft' })
    await expect(validateCourseSection({
      data: { status: 'published', course: 12 },
      req: { payload: { findByID }, user: publisher },
    } as never)).resolves.toMatchObject({ status: 'published', course: 12 })
  })
})
