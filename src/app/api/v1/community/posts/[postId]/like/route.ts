import { NextRequest, NextResponse } from 'next/server'
import type { Payload, Where } from 'payload'
import { getPayloadClient } from '@/server/get-payload'
import { getActiveMember } from '@/server/member-session'
import { checkRateLimit } from '@/server/rate-limit'

export const dynamic = 'force-dynamic'
type RouteContext = { params: Promise<{ postId: string }> }

function isSameOriginMutation(request: NextRequest): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const originHost = new URL(origin).host
    const allowedHost = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).host
    return originHost === request.nextUrl.host || originHost === allowedHost
  } catch {
    return false
  }
}

async function resolvePostId(context: RouteContext): Promise<number | null> {
  const { postId } = await context.params
  if (!/^[1-9]\d{0,9}$/.test(postId)) return null
  const id = Number(postId)
  return Number.isSafeInteger(id) ? id : null
}

async function isPublishedPost(payload: Payload, postId: number): Promise<boolean> {
  const post = await payload.find({
    collection: 'community-posts',
    where: { and: [{ id: { equals: postId } }, { status: { equals: 'published' } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return Boolean(post.docs[0])
}

async function likeCount(payload: Payload, postId: number): Promise<number> {
  const result = await payload.find({
    collection: 'community-post-likes',
    where: { post: { equals: postId } },
    page: 1,
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return result.totalDocs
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
    const count = await likeCount(payload, postId)
    let liked = false
    if (session) {
      const own = await payload.find({
        collection: 'community-post-likes',
        where: { and: [{ member: { equals: session.user.id } }, { post: { equals: postId } }] },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      liked = Boolean(own.docs[0])
    }
    return NextResponse.json({ data: { postId, liked, likeCount: count } })
  } catch (error) {
    console.error('Community like state failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to load like state.' } }, { status: 503 })
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return NextResponse.json({ error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' } }, { status: 415 })
  }
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } }, { status: 403 })
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return NextResponse.json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in to like a post.' } }, { status: 401 })
  const postId = await resolvePostId(context)
  if (postId === null) return NextResponse.json({ error: { code: 'INVALID_POST_ID', message: 'Post ID is invalid.' } }, { status: 400 })

  const rate = await checkRateLimit('community-like:' + String(session.user.id), 120, 60 * 60 * 1000)
  if (rate.unavailable) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMIT_UNAVAILABLE', message: 'Rate limiting is temporarily unavailable.' } },
      { status: 503 },
    )
  }
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'You are liking posts too quickly.' } },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } },
    )
  }

  try {
    if (!await isPublishedPost(session.payload, postId)) {
      return NextResponse.json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'Published post not found.' } }, { status: 404 })
    }
    const where: Where = { and: [{ member: { equals: session.user.id } }, { post: { equals: postId } }] }
    const existing = await session.payload.find({
      collection: 'community-post-likes',
      where,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (existing.docs[0]) {
      return NextResponse.json({ data: { liked: true, alreadyLiked: true, likeCount: await likeCount(session.payload, postId) } })
    }

    try {
      await session.payload.create({
        collection: 'community-post-likes',
        data: { member: session.user.id, post: postId },
        overrideAccess: true,
      })
    } catch (createError) {
      const raced = await session.payload.find({ collection: 'community-post-likes', where, limit: 1, depth: 0, overrideAccess: true }).catch(() => ({ docs: [] }))
      if (!raced.docs[0]) throw createError
    }
    return NextResponse.json({ data: { liked: true, alreadyLiked: false, likeCount: await likeCount(session.payload, postId) } })
  } catch (error) {
    console.error('Community like create failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to like this post.' } }, { status: 503 })
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } }, { status: 403 })
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return NextResponse.json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in to manage your likes.' } }, { status: 401 })
  const postId = await resolvePostId(context)
  if (postId === null) return NextResponse.json({ error: { code: 'INVALID_POST_ID', message: 'Post ID is invalid.' } }, { status: 400 })

  try {
    const where: Where = { and: [{ member: { equals: session.user.id } }, { post: { equals: postId } }] }
    const existing = await session.payload.find({
      collection: 'community-post-likes',
      where,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (existing.docs[0]) {
      await session.payload.delete({ collection: 'community-post-likes', id: existing.docs[0].id, overrideAccess: true })
    }
    return NextResponse.json({ data: { liked: false, deleted: Boolean(existing.docs[0]), likeCount: await likeCount(session.payload, postId) } })
  } catch (error) {
    console.error('Community like removal failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to remove this like.' } }, { status: 503 })
  }
}
