import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'
import { getActiveMember } from '@/server/member-session'
import { checkRateLimit } from '@/server/rate-limit'

export const dynamic = 'force-dynamic'
type RouteContext = { params: Promise<{ postId: string }> }

const commentSchema = z.object({ body: z.string().trim().min(2).max(2000) }).strict()

async function resolvePostId(context: RouteContext): Promise<number | null> {
  const { postId } = await context.params
  if (!/^[1-9]\d{0,9}$/.test(postId)) return null
  const id = Number(postId)
  return Number.isSafeInteger(id) ? id : null
}

async function isPublishedPost(payload: Awaited<ReturnType<typeof getPayloadClient>>, postId: number) {
  const result = await payload.find({
    collection: 'community-posts',
    where: { and: [{ id: { equals: postId } }, { status: { equals: 'published' } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return Boolean(result.docs[0])
}

export async function GET(request: NextRequest, context: RouteContext) {
  const postId = await resolvePostId(context)
  if (postId === null) return NextResponse.json({ error: { code: 'INVALID_POST_ID', message: 'Post ID is invalid.' } }, { status: 400 })

  try {
    const session = await getActiveMember(request).catch(() => null)
    const payload = session?.payload || await getPayloadClient()
    if (!await isPublishedPost(payload, postId)) {
      return NextResponse.json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'Published post not found.' } }, { status: 404 })
    }
    const clauses: Where[] = [
      { post: { equals: postId } },
      { or: session
        ? [
            { status: { equals: 'approved' } },
            { and: [{ member: { equals: session.user.id } }, { status: { equals: 'pending' } }] },
          ]
        : [{ status: { equals: 'approved' } }] },
    ]
    const rawLimit = Number(request.nextUrl.searchParams.get('limit') || 30)
    const limit = Number.isSafeInteger(rawLimit) ? Math.max(1, Math.min(50, rawLimit)) : 30
    const result = await payload.find({
      collection: 'community-comments',
      where: { and: clauses },
      page: 1,
      limit,
      sort: '-createdAt',
      depth: 1,
      overrideAccess: true,
    })

    return NextResponse.json({
      data: {
        items: result.docs.map((comment) => {
          const author = typeof comment.member === 'object' && comment.member !== null
            ? comment.member as unknown as Record<string, unknown>
            : null
          const own = Boolean(session && String(author?.id ?? comment.member) === String(session.user.id))
          return {
            id: comment.id,
            body: comment.body,
            createdAt: comment.createdAt,
            ...(own ? { status: comment.status } : {}),
            member: author
              ? { id: author.id, displayName: author.displayName, jobTitle: author.jobTitle }
              : { id: comment.member },
          }
        }),
        pagination: { page: result.page, pageSize: result.limit, total: result.totalDocs, totalPages: result.totalPages },
      },
    })
  } catch (error) {
    console.error('Community comments read failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to load comments.' } }, { status: 503 })
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return NextResponse.json({ error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' } }, { status: 415 })
  }
  const origin = request.headers.get('origin')
  if (origin) {
    try {
      const originHost = new URL(origin).host
      const allowedHost = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).host
      if (originHost !== request.nextUrl.host && originHost !== allowedHost) {
        return NextResponse.json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } }, { status: 403 })
      }
    } catch {
      return NextResponse.json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } }, { status: 403 })
    }
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return NextResponse.json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in to comment.' } }, { status: 401 })

  const postId = await resolvePostId(context)
  if (postId === null) return NextResponse.json({ error: { code: 'INVALID_POST_ID', message: 'Post ID is invalid.' } }, { status: 400 })

  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 4_000) return NextResponse.json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Comment is too large.' } }, { status: 413 })
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } }, { status: 400 })
  }
  const parsed = commentSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'Comment must contain 2 to 2000 characters.' } }, { status: 422 })

  const rate = await checkRateLimit('community-comment:' + String(session.user.id), 20, 60 * 60 * 1000)
  if (rate.unavailable) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMIT_UNAVAILABLE', message: 'Rate limiting is temporarily unavailable.' } },
      { status: 503 },
    )
  }
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'You are commenting too often. Please try again later.' } },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } },
    )
  }

  try {
    if (!await isPublishedPost(session.payload, postId)) {
      return NextResponse.json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'Published post not found.' } }, { status: 404 })
    }
    const comment = await session.payload.create({
      collection: 'community-comments',
      data: { post: postId, member: session.user.id, body: parsed.data.body, status: 'pending' },
      overrideAccess: true,
      user: session.user,
    })
    return NextResponse.json({ data: { id: comment.id, status: comment.status, createdAt: comment.createdAt, message: 'Comment submitted for review.' } }, { status: 201 })
  } catch (error) {
    console.error('Community comment create failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to submit this comment.' } }, { status: 503 })
  }
}
