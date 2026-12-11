import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'
import { getActiveMember } from '@/server/member-session'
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
    const session = await getActiveMember(request).catch(() => null)
    const payload = session?.payload || await getPayloadClient()
    const feed = request.nextUrl.searchParams.get('feed') || 'recommended'
    if (feed !== 'recommended' && feed !== 'following') {
      return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'Feed must be recommended or following.' } }, { status: 422 })
    }
    if (feed === 'following' && !session) {
      return NextResponse.json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in to view your following feed.' } }, { status: 401 })
    }

    const rawPage = Number(request.nextUrl.searchParams.get('page') || 1)
    const rawLimit = Number(request.nextUrl.searchParams.get('pageSize') || 12)
    const page = Number.isSafeInteger(rawPage) ? Math.max(1, Math.min(10000, rawPage)) : 1
    const limit = Number.isSafeInteger(rawLimit) ? Math.max(1, Math.min(30, rawLimit)) : 12
    const query = (request.nextUrl.searchParams.get('q') || '').trim().slice(0, 100)

    let where: Where
    if (feed === 'following' && session) {
      const follows = await payload.find({
        collection: 'member-follows',
        where: { follower: { equals: session.user.id } },
        page: 1,
        limit: 1000,
        depth: 0,
        overrideAccess: false,
        user: session.user,
      })
      const followedIDs = [...new Set(follows.docs
        .map((record) => {
          const value = record.followed
          if (typeof value === 'string' || typeof value === 'number') return value
          if (value && typeof value === 'object' && 'id' in value &&
            (typeof value.id === 'string' || typeof value.id === 'number')) return value.id
          return null
        })
        .filter((id): id is string | number => id !== null))]

      if (!followedIDs.length) {
        return NextResponse.json({
          data: { feed, items: [], pagination: { page, pageSize: limit, total: 0, totalPages: 0 } },
        })
      }

      const activeMembers = await payload.find({
        collection: 'members',
        where: { and: [{ id: { in: followedIDs } }, { status: { equals: 'active' } }] },
        page: 1,
        limit: 1000,
        depth: 0,
        overrideAccess: true,
      })
      const activeIDs = activeMembers.docs.map((member) => member.id)
      if (!activeIDs.length) {
        return NextResponse.json({
          data: { feed, items: [], pagination: { page, pageSize: limit, total: 0, totalPages: 0 } },
        })
      }

      const clauses: Where[] = [
        { status: { equals: 'published' } },
        { author: { in: activeIDs } },
      ]
      if (query) {
        clauses.push({
          or: ['title', 'summary', 'topic'].map((field) => ({ [field]: { like: query } })),
        })
      }
      where = { and: clauses }
    } else {
      const clauses: Where[] = [
        session
          ? { or: [{ status: { equals: 'published' } }, { author: { equals: session.user.id } }] }
          : { status: { equals: 'published' } },
      ]
      if (query) {
        clauses.push({
          or: ['title', 'summary', 'topic'].map((field) => ({ [field]: { like: query } })),
        })
      }
      where = { and: clauses }
    }

    const result = await payload.find({
      collection: 'community-posts',
      where,
      page,
      limit,
      sort: '-publishedAt',
      depth: 1,
      overrideAccess: false,
      user: session?.user || undefined,
    })

    return NextResponse.json({
      data: {
        feed,
        items: result.docs.map((post) => {
          const author = typeof post.author === 'object' && post.author !== null
            ? post.author as unknown as Record<string, unknown>
            : null
          const authorID = author?.id ?? post.author
          const isOwnPost = session?.user.collection === 'members' &&
            String(authorID) === String(session.user.id)
          return {
            id: post.id,
            slug: post.slug,
            postType: post.postType,
            title: post.title,
            topic: post.topic,
            summary: post.summary,
            author: author
              ? { id: author.id, displayName: author.displayName, jobTitle: author.jobTitle }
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
      },
    })
  } catch (error) {
    console.error('Community feed failed', { name: error instanceof Error ? error.name : 'UnknownError' })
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
    const session = await getActiveMember(request).catch(() => null)
    if (!session) {
      return NextResponse.json(
        { error: { code: 'AUTH_REQUIRED', message: 'Please sign in with an active verified member account.' } },
        { status: 401 },
      )
    }
    const { payload, user } = session

    const rate = checkRateLimit('community-post:' + String(user.id), 5, 60 * 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: { code: 'RATE_LIMITED', message: 'Please wait before submitting another contribution.' } },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } },
      )
    }

    const post = await payload.create({
      collection: 'community-posts',
      draft: false,
      data: { ...parsed.data, body: parsed.data.body as never, author: user.id },
      user,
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
