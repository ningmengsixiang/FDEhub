import { NextRequest } from 'next/server'
import type { Where } from 'payload'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'
import { isCourseComplete, isLessonComplete } from '@/server/learning-progress'

export const dynamic = 'force-dynamic'

function relationshipID(value: unknown): string | number | null {
  if (typeof value === 'string' || typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = value.id
    if (typeof id === 'string' || typeof id === 'number') return id
  }
  return null
}

export async function GET(request: NextRequest) {
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')

  try {
    const enrollments = await session.payload.find({
      collection: 'course-enrollments',
      where: { member: { equals: session.user.id } },
      sort: '-enrolledAt',
      pagination: false,
      depth: 0,
      overrideAccess: false,
      user: session.user,
    })

    const courseIDs = [...new Set(
      enrollments.docs
        .map((item) => relationshipID(item.course))
        .filter((id): id is string | number => id !== null),
    )]

    if (!courseIDs.length) return apiSuccess(request.headers, { items: [] })

    const [courses, lessons, progress] = await Promise.all([
      session.payload.find({
        collection: 'courses',
        where: { and: [{ id: { in: courseIDs } }, { status: { equals: 'published' } }, { isFree: { equals: true } }] },
        pagination: false,
        depth: 1,
        overrideAccess: true,
      }),
      session.payload.find({
        collection: 'lessons',
        where: { and: [{ course: { in: courseIDs } }, { status: { equals: 'published' } }] },
        pagination: false,
        depth: 0,
        overrideAccess: true,
      }),
      session.payload.find({
        collection: 'lesson-progress',
        where: { and: [{ member: { equals: session.user.id } }, { course: { in: courseIDs } }] },
        pagination: false,
        depth: 0,
        overrideAccess: false,
        user: session.user,
      }),
    ])

    const lessonsByCourse = new Map<string, typeof lessons.docs>()
    for (const lesson of lessons.docs) {
      const courseID = relationshipID(lesson.course)
      if (courseID === null) continue
      const key = String(courseID)
      const list = lessonsByCourse.get(key) || []
      list.push(lesson)
      lessonsByCourse.set(key, list)
    }

    const progressByCourse = new Map<string, typeof progress.docs>()
    for (const record of progress.docs) {
      const courseID = relationshipID(record.course)
      if (courseID === null) continue
      const key = String(courseID)
      const list = progressByCourse.get(key) || []
      list.push(record)
      progressByCourse.set(key, list)
    }

    const courseByID = new Map(courses.docs.map((course) => [String(course.id), course]))
    const items = enrollments.docs.flatMap((enrollment) => {
      const courseID = relationshipID(enrollment.course)
      if (courseID === null) return []
      const course = courseByID.get(String(courseID))
      if (!course) return []

      const courseLessons = lessonsByCourse.get(String(courseID)) || []
      const courseProgress = progressByCourse.get(String(courseID)) || []
      const completedLessonIDs = courseProgress
        .filter((record) => isLessonComplete(Number(record.progressPercent || 0), record.completedAt))
        .map((record) => relationshipID(record.lesson))
        .filter((id): id is string | number => id !== null)
      const courseCompleted = isCourseComplete(
        courseLessons.map((lesson) => lesson.id),
        completedLessonIDs,
      )
      const completedLessons = courseLessons.filter((lesson) => completedLessonIDs.some((id) => String(id) === String(lesson.id))).length
      const lastViewedAt = courseProgress
        .map((record) => record.lastViewedAt)
        .filter((value): value is string => typeof value === 'string')
        .sort()
        .at(-1)
      const cover = course.coverImage
      const coverImageUrl = cover && typeof cover === 'object' &&
        'url' in cover && typeof cover.url === 'string' &&
        'isPublic' in cover && cover.isPublic === true &&
        'scanStatus' in cover && cover.scanStatus === 'clean'
        ? cover.url
        : undefined

      return [{
        enrollmentId: enrollment.id,
        status: courseCompleted ? 'completed' : enrollment.status,
        enrolledAt: enrollment.enrolledAt,
        completedAt: enrollment.completedAt || null,
        lastViewedAt: lastViewedAt || null,
        course: {
          id: course.id,
          title: course.title,
          slug: course.slug,
          summary: course.summary,
          instructorName: course.instructorName || 'FDEhub 教学团队',
          level: course.level || 'beginner',
          durationMinutes: Number(course.durationMinutes || 0),
          ...(coverImageUrl ? { coverImageUrl } : {}),
        },
        totalLessons: courseLessons.length,
        completedLessons,
        progressPercent: courseLessons.length ? Math.round(completedLessons / courseLessons.length * 100) : 0,
      }]
    })

    return apiSuccess(request.headers, { items })
  } catch (error) {
    console.error('Member courses failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to load learning records.')
  }
}
