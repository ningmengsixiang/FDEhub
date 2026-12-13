import { NextRequest, NextResponse } from 'next/server'
import { isAdmin } from '../../../../../../access/rbac'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const payload = await getPayloadClient()
    const auth = await payload.auth({ headers: request.headers, canSetHeaders: false })
    const user = auth.user
    if (!isAdmin(user)) {
      return NextResponse.json({ error: { code: 'FORBIDDEN', message: '需要管理员权限查看会员学习统计。' } }, { status: 403 })
    }

    const [courses, enrollments, lessons, progress] = await Promise.all([
      payload.find({ collection: 'courses', limit: 1000, depth: 0, sort: '-updatedAt', user, overrideAccess: false }),
      payload.find({ collection: 'course-enrollments', limit: 1000, depth: 0, user, overrideAccess: false }),
      payload.find({ collection: 'course-lessons', limit: 1000, depth: 0, user, overrideAccess: false }),
      payload.find({ collection: 'lesson-progress', limit: 1000, depth: 0, user, overrideAccess: false }),
    ])

    const courseRows = courses.docs.map((course) => {
      const courseEnrollments = enrollments.docs.filter((item) => String(typeof item.course === 'object' ? item.course.id : item.course) === String(course.id))
      const courseProgress = progress.docs.filter((item) => String(typeof item.course === 'object' ? item.course.id : item.course) === String(course.id))
      const completedEnrollments = courseEnrollments.filter((item) => item.status === 'completed').length
      const activeEnrollments = courseEnrollments.filter((item) => item.status === 'active').length
      const completionRate = courseEnrollments.length
        ? Math.round((completedEnrollments / courseEnrollments.length) * 100)
        : 0
      return {
        id: course.id,
        title: course.title,
        slug: course.slug,
        status: course.status,
        lessonCount: lessons.docs.filter((item) => String(typeof item.course === 'object' ? item.course.id : item.course) === String(course.id)).length,
        enrollmentCount: courseEnrollments.length,
        activeEnrollmentCount: activeEnrollments,
        completedEnrollmentCount: completedEnrollments,
        completionRate,
        progressRecordCount: courseProgress.length,
      }
    })

    return NextResponse.json({
      data: {
        totals: {
          courses: courses.totalDocs,
          publishedCourses: courses.docs.filter((item) => item.status === 'published').length,
          draftCourses: courses.docs.filter((item) => item.status === 'draft').length,
          enrollments: enrollments.totalDocs,
          activeEnrollments: enrollments.docs.filter((item) => item.status === 'active').length,
          completedEnrollments: enrollments.docs.filter((item) => item.status === 'completed').length,
          lessons: lessons.totalDocs,
          progressRecords: progress.totalDocs,
        },
        courses: courseRows,
        generatedAt: new Date().toISOString(),
      },
    })
  } catch {
    return NextResponse.json({ error: { code: 'LEARNING_OVERVIEW_UNAVAILABLE', message: '课程运营数据暂时不可用，请稍后重试。' } }, { status: 503 })
  }
}
