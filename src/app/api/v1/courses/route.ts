import { NextRequest } from 'next/server'
import type { Where } from 'payload'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getPayloadClient } from '@/server/get-payload'
import { parseCourseListQuery } from '@/server/course-query'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const payload = await getPayloadClient()
    const { page, limit, search, level } = parseCourseListQuery(request.nextUrl.searchParams)
    const and: Where[] = [{ status: { equals: 'published' } }]
    if (search) and.push({ or: [{ title: { like: search } }, { summary: { like: search } }] })
    if (level) and.push({ level: { equals: level } })
    const result = await payload.find({
      collection: 'courses',
      where: { and },
      page,
      limit,
      sort: '-publishedAt',
      depth: 1,
      overrideAccess: true,
    })
    return apiSuccess(request.headers, {
      items: result.docs.map((course) => ({
        id: course.id,
        title: course.title,
        slug: course.slug,
        summary: course.summary,
        coverImage: course.coverImage,
        category: course.category,
        tags: course.tags,
        instructorName: course.instructorName,
        level: course.level,
        durationMinutes: course.durationMinutes,
        isFree: true,
        publishedAt: course.publishedAt,
      })),
      pagination: { page: result.page, limit: result.limit, total: result.totalDocs, totalPages: result.totalPages, hasNextPage: result.hasNextPage },
    })
  } catch (error) {
    console.error('Course listing failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to load courses.')
  }
}
