import { NextRequest } from 'next/server'
import type { Where } from 'payload'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const payload = await getPayloadClient()
    const params = request.nextUrl.searchParams
    const page = Math.max(1, Math.min(1000, Number(params.get('page') || 1)))
    const limit = Math.max(1, Math.min(50, Number(params.get('limit') || 20)))
    const search = params.get('q')?.trim().slice(0, 100)
    const level = params.get('level')
    const and: Where[] = [{ status: { equals: 'published' } }]
    if (search) and.push({ or: [{ title: { like: search } }, { summary: { like: search } }] })
    if (level && ['beginner', 'intermediate', 'advanced'].includes(level)) and.push({ level: { equals: level } })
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
