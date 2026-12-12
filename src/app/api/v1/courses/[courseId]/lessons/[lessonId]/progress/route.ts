import { NextRequest } from 'next/server'
import type { Where } from 'payload'
import { z } from 'zod'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'
import { isSameOriginMutation } from '@/server/request-security'
import { calculateLessonProgress, isCourseComplete, isLessonComplete } from '@/server/learning-progress'

export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ courseId: string; lessonId: string }> }
const progressSchema = z.object({
  positionSeconds: z.number().finite().min(0).max(864000),
}).strict()

async function resolve(request: NextRequest, context: Context) {
  const session = await getActiveMember(request)
  if (!session) return { response: apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.') }
  const params = await context.params
  const courseId = Number(params.courseId)
  const lessonId = Number(params.lessonId)
  if (!Number.isSafeInteger(courseId) || courseId < 1 || !Number.isSafeInteger(lessonId) || lessonId < 1) {
    return { response: apiFailure(request.headers, 400, 'VALIDATION_ERROR', 'Invalid course or lesson ID.') }
  }
  const course = await session.payload.findByID({ collection: 'courses', id: courseId, overrideAccess: true }).catch(() => null)
  if (!course || course.status !== 'published' || course.isFree !== true) return { response: apiFailure(request.headers, 404, 'RESOURCE_NOT_FOUND', 'Course not found.') }
  const enrollment = await session.payload.find({ collection: 'course-enrollments', where: { and: [{ member: { equals: session.user.id } }, { course: { equals: courseId } }] }, limit: 1, overrideAccess: true })
  if (!enrollment.docs.length) return { response: apiFailure(request.headers, 403, 'FORBIDDEN', 'Enroll in this free course before saving learning progress.') }
  const lesson = await session.payload.findByID({ collection: 'lessons', id: lessonId, overrideAccess: true }).catch(() => null)
  if (!lesson || Number(typeof lesson.course === 'object' ? lesson.course.id : lesson.course) !== courseId || lesson.status !== 'published') return { response: apiFailure(request.headers, 404, 'RESOURCE_NOT_FOUND', 'Lesson not found.') }
  return { session, courseId, lessonId, lesson }
}

export async function GET(request: NextRequest, context: Context) {
  try {
    const resolved = await resolve(request, context)
    if ('response' in resolved) return resolved.response
    const { session, courseId, lessonId, lesson } = resolved
    const result = await session.payload.find({ collection: 'lesson-progress', where: { and: [{ member: { equals: session.user.id } }, { course: { equals: courseId } }, { lesson: { equals: lessonId } }] }, limit: 1, overrideAccess: false, user: session.user })
    const progress = result.docs[0]
    return apiSuccess(request.headers, progress ? {
      positionSeconds: progress.positionSeconds,
      durationSeconds: progress.durationSeconds,
      progressPercent: progress.progressPercent,
      completedAt: progress.completedAt,
      lastViewedAt: progress.lastViewedAt,
    } : { positionSeconds: 0, durationSeconds: Number(lesson.durationSeconds || 0), progressPercent: 0, completedAt: null, lastViewedAt: null })
  } catch (error) {
    console.error('Learning progress read failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to load learning progress.')
  }
}

export async function PUT(request: NextRequest, context: Context) {
  if (!isSameOriginMutation(request)) {
    return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
  }
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) return apiFailure(request.headers, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.')
  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 4000) return apiFailure(request.headers, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.')
    body = JSON.parse(raw)
  } catch {
    return apiFailure(request.headers, 400, 'INVALID_JSON', 'Request body must be valid JSON.')
  }
  const parsed = progressSchema.safeParse(body)
  if (!parsed.success) return apiFailure(request.headers, 422, 'VALIDATION_ERROR', 'Learning progress is invalid.', parsed.error.flatten().fieldErrors)
  try {
    const resolved = await resolve(request, context)
    if ('response' in resolved) return resolved.response
    const { session, courseId, lessonId, lesson } = resolved
    if (lesson.lessonType !== 'video') return apiFailure(request.headers, 422, 'VALIDATION_ERROR', 'Use the lesson completion endpoint for article and external lessons.')
    const snapshot = calculateLessonProgress(parsed.data.positionSeconds, Number(lesson.durationSeconds || 0))
    const { positionSeconds: position } = snapshot
    const where: Where = { and: [{ member: { equals: session.user.id } }, { course: { equals: courseId } }, { lesson: { equals: lessonId } }] }
    const existing = await session.payload.find({ collection: 'lesson-progress', where, limit: 1, overrideAccess: true })
    const data = { member: session.user.id, course: courseId, lesson: lessonId, positionSeconds: snapshot.positionSeconds, durationSeconds: snapshot.durationSeconds, progressPercent: snapshot.progressPercent }
    let saved
    if (existing.docs[0]) {
      saved = await session.payload.update({
        collection: 'lesson-progress',
        id: existing.docs[0].id,
        data: { positionSeconds: position },
        user: session.user,
        overrideAccess: false,
      })
    } else {
      try {
        saved = await session.payload.create({ collection: 'lesson-progress', data, user: session.user, overrideAccess: true })
      } catch (createError) {
        const raced = await session.payload.find({ collection: 'lesson-progress', where, limit: 1, overrideAccess: true }).catch(() => ({ docs: [] }))
        if (!raced.docs[0]) throw createError
        saved = await session.payload.update({
          collection: 'lesson-progress',
          id: raced.docs[0].id,
          data: { positionSeconds: position },
          user: session.user,
          overrideAccess: false,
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
    const completedLessonIds = allProgress.docs.filter((item) => isLessonComplete(Number(item.progressPercent), item.completedAt)).map((item) => item.lesson && typeof item.lesson === 'object' ? item.lesson.id : item.lesson)
    const courseCompleted = isCourseComplete(publishedLessons.docs.map((item) => item.id), completedLessonIds)
    if (courseCompleted) {
      const enrollment = await session.payload.find({
        collection: 'course-enrollments',
        where: { and: [{ member: { equals: session.user.id } }, { course: { equals: courseId } }] },
        limit: 1,
        overrideAccess: true,
      })
      if (enrollment.docs[0] && enrollment.docs[0].status !== 'completed') {
        await session.payload.update({
          collection: 'course-enrollments',
          id: enrollment.docs[0].id,
          data: { status: 'completed', completedAt: new Date().toISOString() },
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
    console.error('Learning progress write failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to save learning progress.')
  }
}
