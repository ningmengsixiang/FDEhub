import { NextRequest } from 'next/server'
import type { Where } from 'payload'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'
import { isSameOriginMutation } from '@/server/request-security'

export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ courseId: string }> }

export async function POST(request: NextRequest, context: Context) {
  if (!isSameOriginMutation(request)) {
    return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')
  const { courseId: rawId } = await context.params
  const courseId = Number(rawId)
  if (!Number.isSafeInteger(courseId) || courseId < 1) return apiFailure(request.headers, 400, 'VALIDATION_ERROR', 'Invalid course ID.')
  try {
    const course = await session.payload.findByID({ collection: 'courses', id: courseId, overrideAccess: true }).catch(() => null)
    // The server enforces free-only V1.0 enrollment; client flags are never trusted.
    if (!course || course.status !== 'published' || course.isFree !== true) return apiFailure(request.headers, 404, 'RESOURCE_NOT_FOUND', 'Free course not found.')
    const where: Where = { and: [{ member: { equals: session.user.id } }, { course: { equals: courseId } }] }
    const existing = await session.payload.find({ collection: 'course-enrollments', where, limit: 1, overrideAccess: true })
    if (existing.docs[0]) return apiSuccess(request.headers, { enrollmentId: existing.docs[0].id, courseId, status: existing.docs[0].status, alreadyEnrolled: true })
    const enrollment = await session.payload.create({
      collection: 'course-enrollments',
      data: { member: session.user.id, course: courseId, status: 'active', enrolledAt: new Date().toISOString() },
      user: session.user,
      overrideAccess: true,
    })
    return apiSuccess(request.headers, { enrollmentId: enrollment.id, courseId, status: enrollment.status, alreadyEnrolled: false }, 201)
  } catch (error) {
    // A concurrent duplicate enrollment is resolved by reading the unique pair.
    const existing = await session.payload.find({ collection: 'course-enrollments', where: { and: [{ member: { equals: session.user.id } }, { course: { equals: courseId } }] } satisfies Where, limit: 1, overrideAccess: true }).catch(() => ({ docs: [] }))
    if (existing.docs[0]) return apiSuccess(request.headers, { enrollmentId: existing.docs[0].id, courseId, status: existing.docs[0].status, alreadyEnrolled: true })
    console.error('Course enrollment failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to enroll in course.')
  }
}
