import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'
import { isSameOriginMutation } from '@/server/request-security'
import { checkRateLimit } from '@/server/rate-limit'

export const dynamic = 'force-dynamic'

const draftSchema = z.object({
  postType: z.enum(['practice', 'discussion', 'case', 'resource']),
  title: z.string().trim().min(8).max(120),
  topic: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(20).max(500),
  body: z.object({
    root: z.object({
      type: z.literal('root'),
      children: z.array(z.record(z.string(), z.unknown())),
      direction: z.enum(['ltr', 'rtl']).nullable(),
      format: z.string(),
      indent: z.number(),
      version: z.number(),
    }).passthrough(),
  }).passthrough().refine(
    (value) => JSON.stringify(value).length <= 30_000,
    'Post body is too large.',
  ),
}).strict()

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

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
  }
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return apiFailure(request.headers, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.')
  }

  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')

  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 36_000) {
      return apiFailure(request.headers, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.')
    }
    body = JSON.parse(raw)
  } catch {
    return apiFailure(request.headers, 400, 'INVALID_JSON', 'Request body must be valid JSON.')
  }

  const parsed = draftSchema.safeParse(body)
  if (!parsed.success) {
    return apiFailure(request.headers, 422, 'VALIDATION_ERROR', 'Please review the draft fields.', parsed.error.flatten().fieldErrors)
  }

  const rate = await checkRateLimit('community-draft:' + String(session.user.id), 20, 60 * 60 * 1000)
  if (rate.unavailable) {
    return apiFailure(request.headers, 503, 'RATE_LIMIT_UNAVAILABLE', 'Draft saving is temporarily unavailable.')
  }
  if (!rate.allowed) {
    return apiFailure(
      request.headers,
      429,
      'RATE_LIMITED',
      'Please wait before saving another draft.',
      undefined,
      { 'Retry-After': String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))) },
    )
  }

  try {
    const post = await session.payload.create({
      collection: 'community-posts',
      draft: false,
      data: {
        ...parsed.data,
        body: parsed.data.body as never,
        author: session.user.id,
        status: 'draft',
        moderationNote: null,
      },
      user: session.user,
      overrideAccess: true,
    })

    return NextResponse.json({
      data: { id: post.id, slug: post.slug, status: post.status, message: 'Draft saved.' },
    }, { status: 201 })
  } catch (error) {
    console.error('Member community draft save failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to save this draft right now.')
  }
}
