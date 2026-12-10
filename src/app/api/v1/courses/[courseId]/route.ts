import { NextRequest } from 'next/server'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getPayloadClient } from '@/server/get-payload'
import { getActiveMember } from '@/server/member-session'

export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ courseId: string }> }

export async function GET(request: NextRequest, context: Context) {
  try {
    const { courseId: rawId } = await context.params
    const courseId = Number(rawId)
    if (!Number.isSafeInteger(courseId) || courseId < 1) return apiFailure(request.headers, 400, 'VALIDATION_ERROR', 'Invalid course ID.')
    const payload = await getPayloadClient()
    const course = await payload.findByID({ collection: 'courses', id: courseId, depth: 1, overrideAccess: true }).catch(() => null)
    if (!course || course.status !== 'published') return apiFailure(request.headers, 404, 'RESOURCE_NOT_FOUND', 'Course not found.')
    const [sections, lessons] = await Promise.all([
      payload.find({ collection: 'course-sections', where: { course: { equals: courseId } }, sort: 'sortOrder', pagination: false, depth: 0, overrideAccess: true }),
      payload.find({ collection: 'lessons', where: { and: [{ course: { equals: courseId } }, { status: { equals: 'published' } }] }, sort: 'sortOrder', pagination: false, depth: 1, overrideAccess: true }),
    ])
    const session = await getActiveMember(request).catch(() => null)
    let enrolled = false
    if (session) {
      const enrollment = await payload.find({ collection: 'course-enrollments', where: { and: [{ member: { equals: session.user.id } }, { course: { equals: courseId } }] }, limit: 1, overrideAccess: true })
      enrolled = enrollment.docs.length > 0
    }
    const lessonItems = lessons.docs.map((lesson) => ({
      id: lesson.id, sectionId: typeof lesson.section === 'object' ? lesson.section.id : lesson.section,
      title: lesson.title, summary: lesson.summary, lessonType: lesson.lessonType,
      durationSeconds: lesson.durationSeconds, isPreview: Boolean(lesson.isPreview),
      // Content is included only for enrolled members or explicitly previewable lessons.
      ...(enrolled || lesson.isPreview ? {
        videoAsset: lesson.videoAsset,
        articleBody: lesson.articleBody,
        externalUrl: lesson.externalUrl,
      } : {}),
    }))
    const visibleSectionIds = new Set(lessonItems.map((lesson) => String(lesson.sectionId)))
    return apiSuccess(request.headers, {
      course: { id: course.id, title: course.title, slug: course.slug, summary: course.summary, description: course.description, coverImage: course.coverImage && typeof course.coverImage === 'object' && course.coverImage.isPublic === true && course.coverImage.scanStatus === 'clean' ? course.coverImage : null, category: course.category, tags: course.tags, instructorName: course.instructorName, level: course.level, durationMinutes: course.durationMinutes, isFree: true, publishedAt: course.publishedAt },
      enrolled,
      // Hide empty sections that contain only draft/offline lessons.
      sections: sections.docs.filter((section) => visibleSectionIds.has(String(section.id))).map((section) => ({ id: section.id, title: section.title, description: section.description, sortOrder: section.sortOrder })),
      lessons: lessonItems,
    })
  } catch (error) {
    console.error('Course detail failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to load course.')
  }
}
