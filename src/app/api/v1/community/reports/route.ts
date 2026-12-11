import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { z } from 'zod'
import { getActiveMember } from '@/server/member-session'
import { checkRateLimit } from '@/server/rate-limit'

export const dynamic = 'force-dynamic'

const schema = z.object({
  targetType: z.enum(['post', 'comment']),
  targetId: z.string().regex(/^[1-9]\d{0,9}$/),
  reason: z.enum(['spam', 'harassment', 'privacy', 'copyright', 'misinformation', 'other']),
  description: z.string().trim().max(1000).optional(),
}).strict()

export async function POST(request: NextRequest) {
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
  if (!session) return NextResponse.json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in to submit a report.' } }, { status: 401 })

  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 3_000) return NextResponse.json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Report is too large.' } }, { status: 413 })
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } }, { status: 400 })
  }
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'Report details are invalid.' } }, { status: 422 })

  const targetId = Number(parsed.data.targetId)
  const rate = await checkRateLimit('community-report:' + String(session.user.id), 5, 60 * 60 * 1000)
  if (rate.unavailable) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMIT_UNAVAILABLE', message: 'Rate limiting is temporarily unavailable.' } },
      { status: 503 },
    )
  }
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'You have submitted too many reports.' } },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } },
    )
  }

  try {
    if (parsed.data.targetType === 'post') {
      const target = await session.payload.find({
        collection: 'community-posts',
        where: { and: [{ id: { equals: targetId } }, { status: { equals: 'published' } }] },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      if (!target.docs[0]) return NextResponse.json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'Report target not found.' } }, { status: 404 })
    } else {
      const target = await session.payload.find({
        collection: 'community-comments',
        where: { and: [{ id: { equals: targetId } }, { status: { equals: 'approved' } }] },
        limit: 1,
        depth: 1,
        overrideAccess: true,
      })
      const comment = target.docs[0]
      if (!comment) return NextResponse.json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'Report target not found.' } }, { status: 404 })
      const relatedPost = typeof comment.post === 'object' && comment.post !== null
        ? comment.post as unknown as Record<string, unknown>
        : null
      const postId = Number(relatedPost?.id ?? comment.post)
      const publicPost = Number.isSafeInteger(postId) && postId > 0
        ? await session.payload.find({
            collection: 'community-posts',
            where: { and: [{ id: { equals: postId } }, { status: { equals: 'published' } }] },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          })
        : { docs: [] }
      if (!publicPost.docs[0]) return NextResponse.json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'Report target not found.' } }, { status: 404 })
    }

    const where: Where = {
      and: [
        { reporter: { equals: session.user.id } },
        { targetType: { equals: parsed.data.targetType } },
        { targetId: { equals: parsed.data.targetId } },
      ],
    }
    const existing = await session.payload.find({
      collection: 'community-reports',
      where,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (existing.docs[0]) return NextResponse.json({ data: { id: existing.docs[0].id, submitted: true, alreadySubmitted: true } })

    try {
      const report = await session.payload.create({
        collection: 'community-reports',
        data: {
          reporter: session.user.id,
          targetType: parsed.data.targetType,
          targetId: parsed.data.targetId,
          reason: parsed.data.reason,
          description: parsed.data.description || undefined,
          status: 'new',
        },
        overrideAccess: true,
        user: session.user,
      })
      return NextResponse.json({ data: { id: report.id, submitted: true, alreadySubmitted: false } }, { status: 201 })
    } catch (createError) {
      const raced = await session.payload.find({ collection: 'community-reports', where, limit: 1, depth: 0, overrideAccess: true }).catch(() => ({ docs: [] }))
      if (raced.docs[0]) return NextResponse.json({ data: { id: raced.docs[0].id, submitted: true, alreadySubmitted: true } })
      throw createError
    }
  } catch (error) {
    console.error('Community report create failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to submit the report.' } }, { status: 503 })
  }
}
