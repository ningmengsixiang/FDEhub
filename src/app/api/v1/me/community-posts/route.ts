import { NextRequest } from 'next/server'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')

  try {
    const rawLimit = Number(request.nextUrl.searchParams.get('limit') || 30)
    const limit = Number.isSafeInteger(rawLimit) ? Math.max(1, Math.min(50, rawLimit)) : 30
    const result = await session.payload.find({
      collection: 'community-posts',
      where: { author: { equals: session.user.id } },
      sort: '-createdAt',
      page: 1,
      limit,
      depth: 0,
      overrideAccess: true,
    })

    return apiSuccess(request.headers, {
      items: result.docs.map((post) => ({
        id: post.id,
        slug: post.slug,
        postType: post.postType,
        title: post.title,
        topic: post.topic,
        summary: post.summary,
        status: post.status,
        moderationNote: post.moderationNote || null,
        publishedAt: post.publishedAt || null,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
      })),
      pagination: {
        page: result.page,
        pageSize: result.limit,
        total: result.totalDocs,
        totalPages: result.totalPages,
      },
    })
  } catch (error) {
    console.error('Member community posts failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to load your community contributions.')
  }
}
