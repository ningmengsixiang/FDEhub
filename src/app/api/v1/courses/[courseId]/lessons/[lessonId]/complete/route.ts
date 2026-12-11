import { NextRequest } from 'next/server'
import type { Where } from 'payload'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'
import { isSameOriginMutation } from '@/server/request-security'
import { isCourseComplete, isLessonComplete } from '@/server/learning-progress'

export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ courseId: string; lessonId: string }> }

export async function POST(request: NextRequest, context: Context) {
  if (!isSameOriginMutation(request)) {
    return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')

  const params = await context.params
  const courseId = Number(params.courseId)
  const lessonId = Number(params.lessonId)
  if (!Number.isSafeInteger(courseId) || courseId < 1 || !Number.isSafeInteger(lessonId) || lessonId < 1) {
    return apiFailure(request.headers, 400, 'VALIDATION_ERROR', 'Invalid course or lesson ID.')
  }

  try {
    const course = await session.payload.findByID({ collection: 'courses', id: courseId, overrideAccess: true }).catch(() => null)
    if (!course || course.status !== 'published' || course.isFree !== true) {
      return apiFailure(request.headers, 404, 'RESOURCE_NOT_FOUND', 'Course not found.')
    }

    const enrollment = await session.payload.find({
      collection: 'course-enrollments',
      where: { and: [{ member: { equals: session.user.id } }, { course: { equals: courseId } }] },
      limit: 1,
      overrideAccess: true,
    })
    if (!enrollment.docs.length) {
      return apiFailure(request.headers, 403, 'FORBIDDEN', 'Enroll in this free course before completing lessons.')
    }

    const lesson = await session.payload.findByID({ collection: 'lessons', id: lessonId, overrideAccess: true }).catch(() => null)
    const lessonCourseID = lesson && lesson.course && typeof lesson.course === 'object' ? lesson.course.id : lesson?.course
    if (!lesson || String(lessonCourseID) !== String(courseId) || lesson.status !== 'published') {
      return apiFailure(request.headers, 404, 'RESOURCE_NOT_FOUND', 'Lesson not found.')
    }
    if (lesson.lessonType === 'video') {
      return apiFailure(request.headers, 422, 'VALIDATION_ERROR', 'Video lessons are completed through playback progress.')
    }

    const now = new Date().toISOString()
    const durationSeconds = Math.max(0, Number(lesson.durationSeconds || 0))
    const where: Where = {
      and: [
        { member: { equals: session.user.id } },
        { course: { equals: courseId } },
        { lesson: { equals: lessonId } },
      ],
    }
    const existing = await session.payload.find({
      collection: 'lesson-progress',
      where,
      limit: 1,
      overrideAccess: true,
    })

    const completedData = {
      positionSeconds: durationSeconds,
      durationSeconds,
      progressPercent: 100,
      completedAt: now,
      lastViewedAt: now,
    }

    let saved
    if (existing.docs[0]) {
      saved = await session.payload.update({
        collection: 'lesson-progress',
        id: existing.docs[0].id,
        data: completedData,
        overrideAccess: true,
      })
    } else {
      const data = {
        member: session.user.id,
        course: courseId,
        lesson: lessonId,
        ...completedData,
      }
      try {
        // Server-side validation above owns this completion; omit member user context so a zero-duration article stays at 100%.
        saved = await session.payload.create({
          collection: 'lesson-progress',
          data,
          overrideAccess: true,
        })
      } catch (createError) {
        const raced = await session.payload.find({ collection: 'lesson-progress', where, limit: 1, overrideAccess: true }).catch(() => ({ docs: [] }))
        if (!raced.docs[0]) throw createError
        saved = await session.payload.update({
          collection: 'lesson-progress',
          id: raced.docs[0].id,
          data: completedData,
          overrideAccess: true,
        })
      }
    }

    const [publishedLessons, allProgress] = await Promise.all([
      session.payload.find({
        collection: 'lessons',
        where: { and: [{ course: { equals: courseId } }, { status: { equals: 'published' } }] },
        pagination: false,
        overrideAccess: true,
      }),
      session.payload.find({
        collection: 'lesson-progress',
        where: { and: [{ member: { equals: session.user.id } }, { course: { equals: courseId } }] },
        pagination: false,
        overrideAccess: true,
      }),
    ])

    const completedLessonIds = allProgress.docs
      .filter((item) => isLessonComplete(Number(item.progressPercent), item.completedAt))
      .map((item) => item.lesson && typeof item.lesson === 'object' ? item.lesson.id : item.lesson)
    const courseCompleted = isCourseComplete(publishedLessons.docs.map((item) => item.id), completedLessonIds)

    if (courseCompleted) {
      const currentEnrollment = await session.payload.find({
        collection: 'course-enrollments',
        where: { and: [{ member: { equals: session.user.id } }, { course: { equals: courseId } }] },
        limit: 1,
        overrideAccess: true,
      })
      if (currentEnrollment.docs[0] && currentEnrollment.docs[0].status !== 'completed') {
        await session.payload.update({
          collection: 'course-enrollments',
          id: currentEnrollment.docs[0].id,
          data: { status: 'completed', completedAt: now },
          overrideAccess: true,
        })
      }
    }

    return apiSuccess(request.headers, {
      positionSeconds: saved.positionSeconds,
      durationSeconds: saved.durationSeconds,
      progressPercent: saved.progressPercent,
      completedAt: saved.completedAt,
      lastViewedAt: saved.lastViewedAt,
      courseCompleted,
    })
  } catch (error) {
    console.error('Non-video lesson completion failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to complete this lesson.')
  }
}
