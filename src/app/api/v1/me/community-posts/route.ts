import { NextRequest } from 'next/server'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const headers = new Headers()
  try {
    const session = await getActiveMember(request.headers)
    if (!session) return apiFailure(headers, 401, 'AUTH_REQUIRED', '请先登录有效的 FDEhub 会员账号。')

    const requestedLimit = Number(request.nextUrl.searchParams.get('limit') || 30)
    const limit = Number.isFinite(requestedLimit) ? Math.max(1, Math.min(50, Math.floor(requestedLimit))) : 30
    const result = await session.payload.find({
      collection: 'community-posts',
      where: { author: { equals: session.user.id } },
      sort: '-createdAt',
      page: 1,
      limit,
      depth: 0,
      overrideAccess: true,
    })

    return apiSuccess(headers, {
      items: result.docs.map((post) => ({
        id: post.id,
        slug: post.slug,
        postType: post.postType,
        title: post.title,
        topic: post.topic,
        summary: post.summary,
        status: post.status,
        moderationNote: post.moderationNote,
        publishedAt: post.publishedAt,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
      })),
      pagination: {
        page: result.page,
        limit: result.limit,
        totalDocs: result.totalDocs,
        totalPages: result.totalPages,
      },
    })
  } catch (error) {
    console.error('Member community submissions unavailable', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return apiFailure(headers, 503, 'COMMUNITY_HISTORY_UNAVAILABLE', '暂时无法读取投稿记录，请稍后重试。')
  }
}
