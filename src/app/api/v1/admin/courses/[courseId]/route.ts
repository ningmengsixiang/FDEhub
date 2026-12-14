import { NextRequest, NextResponse } from 'next/server'
import { canAuthorContent, canReviewContent } from '@/access/rbac'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ courseId: string }> }
type SectionInput = { id?: number | string; title: string; description?: string; sortOrder: number; status: 'draft' | 'published' }
type LessonInput = { id?: number | string; sectionIndex: number; title: string; lessonType: 'video' | 'article' | 'external'; videoUrl?: string; externalUrl?: string; articleText?: string; durationMinutes?: number; sortOrder: number; status: 'draft' | 'published' }

function validHttpURL(value: unknown): boolean {
  if (typeof value !== 'string' || !value.trim()) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function lexicalFromText(value: string) {
  const children = value.split(/\n{2,}/).map((text) => text.trim()).filter(Boolean).map((text) => ({
    type: 'paragraph', version: 1, direction: null, format: '', indent: 0,
    children: [{ type: 'text', version: 1, text, detail: 0, format: 0, mode: 'normal', style: '' }],
  }))
  return { root: { type: 'root', version: 1, direction: null, format: '', indent: 0, children } }
}

export async function PATCH(request: NextRequest, { params }: Context) {
  try {
    const { courseId } = await params
    const payload = await getPayloadClient()
    const auth = await payload.auth({ headers: request.headers, canSetHeaders: false })
    if (!canAuthorContent(auth.user)) return NextResponse.json({ error: { message: '没有课程编辑权限。' } }, { status: 403 })
    const id = Number(courseId)
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: { message: '课程编号无效。' } }, { status: 422 })
    await payload.findByID({ collection: 'courses', id, user: auth.user, overrideAccess: false, depth: 0 })
    const body = await request.json() as { course?: Record<string, unknown>; sections?: SectionInput[]; lessons?: LessonInput[] }
    const course = body.course || {}
    const sections = Array.isArray(body.sections) ? body.sections : []
    const lessons = Array.isArray(body.lessons) ? body.lessons : []
    const title = typeof course.title === 'string' ? course.title.trim() : ''
    const slug = typeof course.slug === 'string' ? course.slug.trim() : ''
    const summary = typeof course.summary === 'string' ? course.summary.trim() : ''
    const status = course.status === 'published' ? 'published' : 'draft'
    if (!title || !slug || !summary) return NextResponse.json({ error: { message: '课程名称、课程标识和课程简介为必填项。' } }, { status: 422 })
    const coverImageID = course.coverImageId ? Number(course.coverImageId) : null
    if (course.coverImageId && (!Number.isInteger(coverImageID) || Number(coverImageID) <= 0)) return NextResponse.json({ error: { message: '课程封面编号无效。' } }, { status: 422 })
    if (coverImageID) {
      const media = await payload.findByID({ collection: 'media', id: coverImageID, user: auth.user, overrideAccess: false, depth: 0 })
      const uploaderID = typeof media.uploadedBy === 'object' && media.uploadedBy ? media.uploadedBy.id : media.uploadedBy
      if (!media.isPublic && String(uploaderID) !== String(auth.user?.id)) return NextResponse.json({ error: { message: '不能关联其他用户的私有封面素材。' } }, { status: 403 })
    }
    if (status === 'published' && !canReviewContent(auth.user)) return NextResponse.json({ error: { message: '当前角色只能保存草稿，不能发布课程。' } }, { status: 403 })
    if (sections.some((item) => !item.title?.trim() || !Number.isFinite(item.sortOrder) || item.sortOrder < 0)) return NextResponse.json({ error: { message: '每个章节都必须填写名称和有效排序值。' } }, { status: 422 })
    if (lessons.some((item) => !item.title?.trim() || !Number.isInteger(item.sectionIndex) || !sections[item.sectionIndex] || !Number.isFinite(item.sortOrder) || item.sortOrder < 0 || !['video', 'article', 'external'].includes(item.lessonType))) return NextResponse.json({ error: { message: '课时名称、所属章节、内容形式或排序值无效。' } }, { status: 422 })
    for (const section of sections) {
      if (!section.id) continue
      const sectionID = Number(section.id)
      if (!Number.isInteger(sectionID) || sectionID <= 0) return NextResponse.json({ error: { message: '章节编号无效。' } }, { status: 422 })
      const existing = await payload.findByID({ collection: 'course-sections', id: sectionID, user: auth.user, overrideAccess: false, depth: 0 })
      const ownerID = typeof existing.course === 'object' && existing.course ? existing.course.id : existing.course
      if (String(ownerID) !== String(id)) return NextResponse.json({ error: { message: '章节不属于当前课程，已拒绝修改。' } }, { status: 403 })
    }
    for (const lesson of lessons) {
      if (lesson.id) {
        const lessonID = Number(lesson.id)
        if (!Number.isInteger(lessonID) || lessonID <= 0) return NextResponse.json({ error: { message: '课时编号无效。' } }, { status: 422 })
        const existing = await payload.findByID({ collection: 'course-lessons', id: lessonID, user: auth.user, overrideAccess: false, depth: 0 })
        const ownerID = typeof existing.course === 'object' && existing.course ? existing.course.id : existing.course
        if (String(ownerID) !== String(id)) return NextResponse.json({ error: { message: '课时不属于当前课程，已拒绝修改。' } }, { status: 403 })
      }
      if (lesson.lessonType === 'video' && !validHttpURL(lesson.videoUrl)) return NextResponse.json({ error: { message: '视频课时必须填写有效的 HTTP/HTTPS 地址。' } }, { status: 422 })
      if (lesson.lessonType === 'external' && !validHttpURL(lesson.externalUrl)) return NextResponse.json({ error: { message: '外部课程必须填写有效的 HTTP/HTTPS 地址。' } }, { status: 422 })
      if (lesson.lessonType === 'article' && !lesson.articleText?.trim()) return NextResponse.json({ error: { message: '图文课时必须填写正文。' } }, { status: 422 })
    }

    const savedSections: Array<{ id: number | string }> = []
    for (const section of sections) {
      const data = { course: id, title: section.title.trim(), description: section.description || '', sortOrder: section.sortOrder, status: status === 'published' ? 'published' : 'draft' }
      const sectionId = section.id ? Number(section.id) : null
      const saved = sectionId
        ? await payload.update({ collection: 'course-sections', id: sectionId, user: auth.user, overrideAccess: false, data: data as never })
        : await payload.create({ collection: 'course-sections', user: auth.user, overrideAccess: false, data: data as never })
      savedSections.push({ id: (saved as { id: number | string }).id })
    }

    for (const lesson of lessons) {
      const section = savedSections[lesson.sectionIndex]
      const data = {
        course: id,
        section: section.id,
        title: lesson.title.trim(),
        lessonType: lesson.lessonType,
        videoUrl: lesson.lessonType === 'video' ? lesson.videoUrl || '' : '',
        externalUrl: lesson.lessonType === 'external' ? lesson.externalUrl || '' : '',
        content: lesson.lessonType === 'article' ? lexicalFromText(lesson.articleText || '') : null,
        durationMinutes: lesson.durationMinutes || 0,
        sortOrder: lesson.sortOrder,
        status: status === 'published' ? 'published' : 'draft',
      }
      const lessonId = lesson.id ? Number(lesson.id) : null
      if (lessonId) await payload.update({ collection: 'course-lessons', id: lessonId, user: auth.user, overrideAccess: false, data: data as never })
      else await payload.create({ collection: 'course-lessons', user: auth.user, overrideAccess: false, data: data as never })
    }

    const updated = await payload.update({
      collection: 'courses', id, user: auth.user, overrideAccess: false,
      data: {
        title, slug, summary,
        level: ['beginner', 'intermediate', 'advanced'].includes(String(course.level)) ? course.level as 'beginner' | 'intermediate' | 'advanced' : 'beginner',
        instructorName: typeof course.instructorName === 'string' ? course.instructorName : '',
        durationMinutes: Number(course.durationMinutes) || 0,
        priceType: 'free',
        coverImage: coverImageID,
        status,
      },
    })
    return NextResponse.json({ data: { id: updated.id, status: updated.status } })
  } catch (error) {
    const message = error instanceof Error ? error.message : '保存课程失败，请检查内容后重试。'
    return NextResponse.json({ error: { message } }, { status: 400 })
  }
}
