import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'
import { checkRateLimit } from '@/server/rate-limit'

export const dynamic = 'force-dynamic'

const postSchema = z.object({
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
})

export async function GET(request: NextRequest) {
  try {
    const payload = await getPayloadClient()
    const auth = await payload.auth({ headers: request.headers, canSetHeaders: false })
    const page = Math.max(1, Math.min(10000, Number(request.nextUrl.searchParams.get('page') || 1)))
    const limit = Math.max(1, Math.min(30, Number(request.nextUrl.searchParams.get('pageSize') || 12)))
    const where: Where = auth.user?.collection === 'members' && auth.user.status === 'active'
      ? { or: [{ status: { equals: 'published' } }, { author: { equals: auth.user.id } }] }
      : { status: { equals: 'published' } }

    const result = await payload.find({
      collection: 'community-posts',
      where,
      page,
      limit,
      sort: '-publishedAt',
      depth: 1,
      overrideAccess: false,
      user: auth.user || undefined,
    })

    return NextResponse.json({
      data: result.docs.map((post) => {
        const author = typeof post.author === 'object' && post.author !== null
          ? post.author as unknown as Record<string, unknown>
          : null
        const authorID = author?.id ?? post.author
        const isOwnPost = auth.user?.collection === 'members' &&
          String(authorID) === String(auth.user.id)
        return {
          id: post.id,
          slug: post.slug,
          postType: post.postType,
          title: post.title,
          topic: post.topic,
          summary: post.summary,
          author: author
            ? {
                id: author.id,
                displayName: author.displayName,
                jobTitle: author.jobTitle,
              }
            : { id: post.author },
          status: post.status,
          publishedAt: post.publishedAt,
          ...(isOwnPost ? { moderationNote: post.moderationNote } : {}),
        }
      }),
      pagination: {
        page: result.page,
        pageSize: result.limit,
        total: result.totalDocs,
        totalPages: result.totalPages,
      },
    })
  } catch {
    return NextResponse.json(
      { error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Community posts are temporarily unavailable.' } },
      { status: 503 },
    )
  }
}

export async function POST(request: NextRequest) {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return NextResponse.json(
      { error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' } },
      { status: 415 },
    )
  }

  const origin = request.headers.get('origin')
  if (origin) {
    try {
      const originHost = new URL(origin).host
      const allowedHost = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).host
      if (originHost !== request.nextUrl.host && originHost !== allowedHost) {
        return NextResponse.json(
          { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } },
          { status: 403 },
        )
      }
    } catch {
      return NextResponse.json(
        { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } },
        { status: 403 },
      )
    }
  }

  const contentLength = Number(request.headers.get('content-length') || 0)
  if (Number.isFinite(contentLength) && contentLength > 36_000) {
    return NextResponse.json(
      { error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } },
      { status: 413 },
    )
  }

  let body: unknown
  try {
    const rawBody = await request.text()
    if (rawBody.length > 36_000) {
      return NextResponse.json(
        { error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } },
        { status: 413 },
      )
    }
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
      { status: 400 },
    )
  }

  const parsed = postSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Please review the post fields.', fields: parsed.error.flatten().fieldErrors } },
      { status: 422 },
    )
  }

  try {
    const payload = await getPayloadClient()
    const auth = await payload.auth({ headers: request.headers, canSetHeaders: false })
    if (!auth.user || auth.user.collection !== 'members' || auth.user.status !== 'active') {
      return NextResponse.json(
        { error: { code: 'AUTH_REQUIRED', message: 'Please sign in with an active verified member account.' } },
        { status: 401 },
      )
    }

    const rate = checkRateLimit('community-post:' + String(auth.user.id), 5, 60 * 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: { code: 'RATE_LIMITED', message: 'Please wait before submitting another contribution.' } },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } },
      )
    }

    const post = await payload.create({
      collection: 'community-posts',
      draft: false,
      data: { ...parsed.data, body: parsed.data.body as never, author: auth.user.id },
      user: auth.user,
      overrideAccess: false,
    })

    return NextResponse.json(
      { data: { id: post.id, slug: post.slug, status: post.status, message: 'Your contribution has been submitted for review.' } },
      { status: 201 },
    )
  } catch (error) {
    console.error('Community contribution failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.json(
      { error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to submit your contribution right now.' } },
      { status: 503 },
    )
  }
}
