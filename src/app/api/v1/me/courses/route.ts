import { NextRequest } from 'next/server'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')
  try {
    const result = await session.payload.find({
      collection: 'course-enrollments',
      where: { member: { equals: session.user.id } },
      sort: '-enrolledAt',
      limit: 100,
      depth: 1,
      overrideAccess: false,
      user: session.user,
    })
    return apiSuccess(request.headers, { items: result.docs.map((item) => ({
      enrollmentId: item.id,
      status: item.status,
      enrolledAt: item.enrolledAt,
      completedAt: item.completedAt,
      course: item.course,
    })) })
  } catch (error) {
    console.error('Member courses failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to load learning records.')
  }
}
