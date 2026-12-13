import { NextRequest } from 'next/server'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'

export const dynamic = 'force-dynamic'

type Identifier = string | number
type Relation = Identifier | { id?: Identifier; url?: string; isPublic?: boolean; scanStatus?: string }

function relationID(value: Relation | null | undefined): Identifier | null {
  if (value === null || value === undefined) return null
  return typeof value === 'object' ? value.id ?? null : value
}

function relationRecord(value: Relation | null | undefined) {
  return value && typeof value === 'object' ? value : null
}

export async function GET(request: NextRequest) {
  const headers = new Headers()
  try {
    const session = await getActiveMember(request.headers)
    if (!session) return apiFailure(headers, 401, 'AUTH_REQUIRED', '请先登录有效的 FDEhub 会员账号。')

    const { payload, user } = session
    const enrollments = await payload.find({
      collection: 'course-enrollments',
      where: { member: { equals: user.id } },
      sort: '-enrolledAt',
      limit: 100,
      depth: 0,
      overrideAccess: false,
      user,
    })

    if (!enrollments.docs.length) return apiSuccess(headers, { items: [] })

    const courseIDs = [...new Set(enrollments.docs
      .map((enrollment) => relationID(enrollment.course as Relation))
      .filter((id): id is Identifier => id !== null))]
    if (!courseIDs.length) return apiSuccess(headers, { items: [] })

    const coursesResult = await payload.find({
      collection: 'courses',
      where: {
        and: [
          { id: { in: courseIDs } },
          { status: { equals: 'published' } },
          { priceType: { equals: 'free' } },
        ],
      },
      limit: 100,
      depth: 1,
      overrideAccess: false,
      user,
    })
    const courses = coursesResult.docs
    if (!courses.length) return apiSuccess(headers, { items: [] })

    const visibleCourseIDs = courses.map((course) => course.id)
    const [lessonsResult, progressResult] = await Promise.all([
      payload.find({
        collection: 'course-lessons',
        where: { and: [{ course: { in: visibleCourseIDs } }, { status: { equals: 'published' } }] },
        limit: 1000,
        depth: 0,
        overrideAccess: false,
        user,
      }),
      payload.find({
        collection: 'lesson-progress',
        where: { and: [{ member: { equals: user.id } }, { course: { in: courseIDs } }] },
        limit: 2000,
        depth: 0,
        overrideAccess: false,
        user,
      }),
    ])

    const lessonsByCourse = new Map<string, number>()
    for (const lesson of lessonsResult.docs) {
      const courseID = relationID(lesson.course as Relation)
      if (courseID !== null) lessonsByCourse.set(String(courseID), (lessonsByCourse.get(String(courseID)) || 0) + 1)
    }

    const progressByCourse = new Map<string, Array<(typeof progressResult.docs)[number]>>()
    for (const progress of progressResult.docs) {
      const courseID = relationID(progress.course as Relation)
      if (courseID === null) continue
      const key = String(courseID)
      progressByCourse.set(key, [...(progressByCourse.get(key) || []), progress])
    }

    const courseByID = new Map(courses.map((course) => [String(course.id), course]))
    const items = enrollments.docs.flatMap((enrollment) => {
      const courseID = relationID(enrollment.course as Relation)
      if (courseID === null) return []
      const course = courseByID.get(String(courseID))
      if (!course) return []

      const courseProgress = progressByCourse.get(String(courseID)) || []
      const totalLessons = lessonsByCourse.get(String(courseID)) || 0
      const completedLessons = courseProgress.filter((item) =>
        Boolean(item.completedAt) || Number(item.progressPercent || 0) >= 100,
      ).length
      const lastViewedAt = courseProgress
        .map((item) => item.lastViewedAt)
        .filter((value): value is string => typeof value === 'string')
        .sort((a, b) => b.localeCompare(a))[0]
      const cover = relationRecord(course.coverImage as Relation)
      const coverImageUrl = cover?.isPublic === true && cover.scanStatus === 'clean' && typeof cover.url === 'string'
        ? cover.url
        : undefined

      return [{
        enrollmentId: enrollment.id,
        status: enrollment.status,
        enrolledAt: enrollment.enrolledAt,
        completedAt: enrollment.completedAt,
        course: {
          id: course.id,
          title: course.title,
          slug: course.slug,
          summary: course.summary,
          level: course.level,
          instructorName: course.instructorName,
          durationMinutes: course.durationMinutes,
          ...(coverImageUrl ? { coverImageUrl } : {}),
        },
        totalLessons,
        completedLessons,
        progressPercent: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
        lastViewedAt: lastViewedAt || null,
      }]
    })

    return apiSuccess(headers, { items })
  } catch (error) {
    console.error('Member course history unavailable', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return apiFailure(headers, 503, 'COURSE_HISTORY_UNAVAILABLE', '暂时无法读取学习记录，请稍后重试。')
  }
}
