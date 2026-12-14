import { NextRequest } from 'next/server'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'

export const dynamic = 'force-dynamic'
type RouteArgs = { params: Promise<{ lessonId: string }> }

export async function GET(request: NextRequest, { params }: RouteArgs) {
  const headers = new Headers()
  try {
    const session = await getActiveMember(request.headers)
    if (!session) return apiFailure(headers, 401, 'AUTH_REQUIRED', '请先登录有效的 FDEhub 会员账号。')
    const { lessonId } = await params
    if (!lessonId || lessonId.length > 80) return apiFailure(headers, 400, 'INVALID_LESSON_ID', '课时 ID 无效。')
    const { payload, user } = session
    const lessonResult = await payload.find({
      collection: 'course-lessons',
      where: { and: [{ id: { equals: lessonId } }, { status: { equals: 'published' } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    const lesson = lessonResult.docs[0]
    if (!lesson) return apiFailure(headers, 404, 'LESSON_NOT_AVAILABLE', '课时不存在或尚未发布。')
    const courseID = typeof lesson.course === 'object' ? lesson.course.id : lesson.course
    const courseResult = await payload.find({
      collection: 'courses',
      where: { and: [{ id: { equals: courseID } }, { status: { equals: 'published' } }, { priceType: { equals: 'free' } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    if (!courseResult.docs[0]) return apiFailure(headers, 404, 'COURSE_NOT_AVAILABLE', '所属课程当前不可学习。')
    const enrollment = await payload.find({
      collection: 'course-enrollments',
      where: { and: [{ member: { equals: user.id } }, { course: { equals: courseID } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    if (!enrollment.docs[0]) return apiFailure(headers, 403, 'ENROLLMENT_REQUIRED', '请先加入该课程，再查看学习进度。')
    const result = await payload.find({
      collection: 'lesson-progress',
      where: { and: [{ member: { equals: user.id } }, { lesson: { equals: lesson.id } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    const progress = result.docs[0]
    return apiSuccess(headers, {
      progress: progress ? {
        progressPercent: progress.progressPercent || 0,
        lastPositionSeconds: progress.lastPositionSeconds || 0,
        durationSeconds: progress.durationSeconds || null,
        completed: Boolean(progress.completedAt) || Number(progress.progressPercent || 0) >= 90,
        completedAt: progress.completedAt || null,
        lastViewedAt: progress.lastViewedAt || null,
      } : { progressPercent: 0, completed: false, completedAt: null, lastViewedAt: null },
    })
  } catch (error) {
    console.error('Lesson progress read failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(headers, 503, 'LESSON_PROGRESS_UNAVAILABLE', '暂时无法读取学习进度，请稍后重试。')
  }
}


export async function POST(request: NextRequest, { params }: RouteArgs) {
  const headers = new Headers()
  try {
    const session = await getActiveMember(request.headers)
    if (!session) return apiFailure(headers, 401, 'AUTH_REQUIRED', '请先登录有效的 FDEhub 会员账号。')
    const { lessonId } = await params
    if (!lessonId || lessonId.length > 80) return apiFailure(headers, 400, 'INVALID_LESSON_ID', '课时 ID 无效。')
    const { payload, user } = session
    const lessonResult = await payload.find({
      collection: 'course-lessons',
      where: { and: [{ id: { equals: lessonId } }, { status: { equals: 'published' } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    const lesson = lessonResult.docs[0]
    if (!lesson) return apiFailure(headers, 404, 'LESSON_NOT_AVAILABLE', '课时不存在或尚未发布。')
    const courseID = typeof lesson.course === 'object' ? lesson.course.id : lesson.course
    const courseResult = await payload.find({
      collection: 'courses',
      where: { and: [{ id: { equals: courseID } }, { status: { equals: 'published' } }, { priceType: { equals: 'free' } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    if (!courseResult.docs[0]) return apiFailure(headers, 404, 'COURSE_NOT_AVAILABLE', '所属课程当前不可学习。')
    const enrollment = await payload.find({
      collection: 'course-enrollments',
      where: { and: [{ member: { equals: user.id } }, { course: { equals: courseID } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    if (!enrollment.docs[0]) return apiFailure(headers, 403, 'ENROLLMENT_REQUIRED', '请先加入该课程，再记录最近学习时间。')
    let playback: { lastPositionSeconds?: unknown; durationSeconds?: unknown } = {}
    try {
      const body: unknown = await request.json()
      if (body && typeof body === 'object') playback = body as typeof playback
    } catch {
      // A view-only POST without a body remains supported.
    }
    const lastPositionSeconds = playback.lastPositionSeconds
    const durationSeconds = playback.durationSeconds
    if (lastPositionSeconds !== undefined && (typeof lastPositionSeconds !== 'number' || !Number.isFinite(lastPositionSeconds) || lastPositionSeconds < 0 || lastPositionSeconds > 7 * 24 * 60 * 60)) {
      return apiFailure(headers, 422, 'INVALID_PLAYBACK_POSITION', '视频播放位置无效。')
    }
    if (durationSeconds !== undefined && (typeof durationSeconds !== 'number' || !Number.isFinite(durationSeconds) || durationSeconds <= 0 || durationSeconds > 7 * 24 * 60 * 60)) {
      return apiFailure(headers, 422, 'INVALID_VIDEO_DURATION', '视频时长无效。')
    }
    const existing = await payload.find({
      collection: 'lesson-progress',
      where: { and: [{ member: { equals: user.id } }, { lesson: { equals: lesson.id } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    const now = new Date().toISOString()
    const current = existing.docs[0]
    const data = {
      member: user.id,
      course: courseID,
      lesson: lesson.id,
      progressPercent: current?.progressPercent || 0,
      lastPositionSeconds: lastPositionSeconds === undefined ? (current?.lastPositionSeconds || 0) : Math.floor(lastPositionSeconds),
      durationSeconds: durationSeconds === undefined ? (current?.durationSeconds || null) : Math.floor(durationSeconds),
      completedAt: current?.completedAt || null,
      lastViewedAt: now,
    }
    const progress = current
      ? await payload.update({ collection: 'lesson-progress', id: current.id, data, overrideAccess: true })
      : await payload.create({ collection: 'lesson-progress', data, overrideAccess: true })
    return apiSuccess(headers, { progress })
  } catch (error) {
    console.error('Lesson view tracking failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(headers, 503, 'LESSON_VIEW_TRACKING_FAILED', '暂时无法记录最近学习时间。')
  }
}

export async function PATCH(request: NextRequest, { params }: RouteArgs) {
  const headers = new Headers()
  try {
    const session = await getActiveMember(request.headers)
    if (!session) return apiFailure(headers, 401, 'AUTH_REQUIRED', '请先登录有效的 FDEhub 会员账号。')
    const { lessonId } = await params
    if (!lessonId || lessonId.length > 80) return apiFailure(headers, 400, 'INVALID_LESSON_ID', '课时 ID 无效。')

    let body: unknown
    try { body = await request.json() } catch {
      return apiFailure(headers, 400, 'INVALID_JSON', '请求内容必须是有效的 JSON。')
    }
    const rawProgress = body && typeof body === 'object' && 'progressPercent' in body
      ? (body as { progressPercent?: unknown }).progressPercent : undefined
    if (typeof rawProgress !== 'number' || !Number.isFinite(rawProgress) || rawProgress < 0 || rawProgress > 100) {
      return apiFailure(headers, 422, 'INVALID_PROGRESS', '学习进度必须是 0 到 100 之间的数字。')
    }

    const { payload, user } = session
    const lessonResult = await payload.find({
      collection: 'course-lessons',
      where: { and: [{ id: { equals: lessonId } }, { status: { equals: 'published' } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    const lesson = lessonResult.docs[0]
    if (!lesson) return apiFailure(headers, 404, 'LESSON_NOT_AVAILABLE', '课时不存在或尚未发布。')
    const courseID = typeof lesson.course === 'object' ? lesson.course.id : lesson.course
    const courseResult = await payload.find({
      collection: 'courses',
      where: { and: [{ id: { equals: courseID } }, { status: { equals: 'published' } }, { priceType: { equals: 'free' } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    if (!courseResult.docs[0]) return apiFailure(headers, 404, 'COURSE_NOT_AVAILABLE', '所属课程当前不可学习。')

    const enrollmentResult = await payload.find({
      collection: 'course-enrollments',
      where: { and: [{ member: { equals: user.id } }, { course: { equals: courseID } }, { status: { equals: 'active' } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    const enrollment = enrollmentResult.docs[0]
    if (!enrollment) return apiFailure(headers, 403, 'ENROLLMENT_REQUIRED', '请先加入该课程，再记录学习进度。')

    const existing = await payload.find({
      collection: 'lesson-progress',
      where: { and: [{ member: { equals: user.id } }, { lesson: { equals: lesson.id } }] },
      limit: 1, depth: 0, overrideAccess: true,
    })
    const now = new Date().toISOString()
    const progressPercent = Math.round(rawProgress)
    const completedAt = progressPercent >= 90 ? (existing.docs[0]?.completedAt || now) : null
    const data = { member: user.id, course: courseID, lesson: lesson.id, progressPercent, completedAt, lastViewedAt: now }
    const progress = existing.docs[0]
      ? await payload.update({ collection: 'lesson-progress', id: existing.docs[0].id, data, overrideAccess: true })
      : await payload.create({ collection: 'lesson-progress', data, overrideAccess: true })

    const [lessons, progressRows] = await Promise.all([
      payload.find({
        collection: 'course-lessons',
        where: { and: [{ course: { equals: courseID } }, { status: { equals: 'published' } }] },
        limit: 1000, depth: 0, overrideAccess: true,
      }),
      payload.find({
        collection: 'lesson-progress',
        where: { and: [{ member: { equals: user.id } }, { course: { equals: courseID } }] },
        limit: 1000, depth: 0, overrideAccess: true,
      }),
    ])
    const completedIDs = new Set(progressRows.docs
      .filter((row) => Boolean(row.completedAt) || Number(row.progressPercent || 0) >= 90)
      .map((row) => String(typeof row.lesson === 'object' ? row.lesson.id : row.lesson)))
    const allCompleted = lessons.docs.length > 0 && lessons.docs.every((item) => completedIDs.has(String(item.id)))
    if (allCompleted) {
      await payload.update({
        collection: 'course-enrollments', id: enrollment.id,
        data: { status: 'completed', completedAt: enrollment.completedAt || now },
        overrideAccess: true,
      })
    }
    return apiSuccess(headers, {
      progress,
      courseProgress: {
        totalLessons: lessons.docs.length,
        completedLessons: completedIDs.size,
        progressPercent: lessons.docs.length ? Math.round((completedIDs.size / lessons.docs.length) * 100) : 0,
        completed: allCompleted,
      },
    })
  } catch (error) {
    console.error('Lesson progress update failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(headers, 503, 'LESSON_PROGRESS_FAILED', '暂时无法保存学习进度，请稍后重试。')
  }
}
