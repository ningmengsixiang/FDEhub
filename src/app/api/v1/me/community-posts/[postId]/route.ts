import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { z } from 'zod'
import { getActiveMember } from '@/server/member-session'
import { checkRateLimit } from '@/server/rate-limit'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ postId: string }> }

const editableStatuses = ['draft', 'revision_requested'] as const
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
}).strict()

function sameOrigin(request: NextRequest): boolean {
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

function lexicalToPlainText(value: unknown): string {
  if (!value || typeof value !== 'object') return ''
  const root = (value as Record<string, unknown>).root
  if (!root || typeof root !== 'object') return ''
  const children = (root as Record<string, unknown>).children
  if (!Array.isArray(children)) return ''

  const readNode = (node: unknown): string => {
    if (!node || typeof node !== 'object') return ''
    const current = node as Record<string, unknown>
    if (current.type === 'linebreak') return '\n'
    if (typeof current.text === 'string') return current.text
    if (!Array.isArray(current.children)) return ''
    return current.children.map(readNode).join('')
  }

  return children.map(readNode).map((text) => text.trim()).filter(Boolean).join('\n\n')
}

function ownEditableWhere(postId: number, memberId: number): Where {
  return {
    and: [
      { id: { equals: postId } },
      { author: { equals: memberId } },
      { status: { in: [...editableStatuses] } },
    ],
  }
}

async function resolvePostId(context: RouteContext): Promise<number | null> {
  const { postId } = await context.params
  if (!/^[1-9]\d{0,9}$/.test(postId)) return null
  const id = Number(postId)
  return Number.isSafeInteger(id) ? id : null
}

export async function GET(request: NextRequest, context: RouteContext) {
  const session = await getActiveMember(request).catch(() => null)
  if (!session) {
    return NextResponse.json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in with an active member account.' } }, { status: 401 })
  }

  const postId = await resolvePostId(context)
  if (postId === null) {
    return NextResponse.json({ error: { code: 'INVALID_POST_ID', message: 'Post ID is invalid.' } }, { status: 400 })
  }

  try {
    const result = await session.payload.find({
      collection: 'community-posts',
      where: ownEditableWhere(postId, Number(session.user.id)),
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const post = result.docs[0]
    if (!post) {
      return NextResponse.json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'This post is not editable or does not belong to you.' } }, { status: 404 })
    }

    return NextResponse.json({
      data: {
        id: post.id,
        postType: post.postType,
        title: post.title,
        topic: post.topic,
        summary: post.summary,
        bodyText: lexicalToPlainText(post.body),
        status: post.status,
        moderationNote: post.moderationNote || null,
      },
    })
  } catch (error) {
    console.error('Community post edit read failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to load this post for editing.' } }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } }, { status: 403 })
  }
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return NextResponse.json({ error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' } }, { status: 415 })
  }

  const session = await getActiveMember(request).catch(() => null)
  if (!session) {
    return NextResponse.json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in with an active member account.' } }, { status: 401 })
  }

  const postId = await resolvePostId(context)
  if (postId === null) {
    return NextResponse.json({ error: { code: 'INVALID_POST_ID', message: 'Post ID is invalid.' } }, { status: 400 })
  }

  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 36_000) {
      return NextResponse.json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } }, { status: 413 })
    }
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } }, { status: 400 })
  }

  const parsed = postSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({
      error: { code: 'VALIDATION_ERROR', message: 'Please review the post fields.', fields: parsed.error.flatten().fieldErrors },
    }, { status: 422 })
  }

  const rate = await checkRateLimit('community-post-edit:' + String(session.user.id), 10, 60 * 60 * 1000)
  if (rate.unavailable) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMIT_UNAVAILABLE', message: 'Post submission is temporarily unavailable.' } },
      { status: 503 },
    )
  }
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'Please wait before resubmitting this contribution.' } },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } },
    )
  }

  try {
    const updated = await session.payload.update({
      collection: 'community-posts',
      where: ownEditableWhere(postId, Number(session.user.id)),
      data: {
        ...parsed.data,
        body: parsed.data.body as never,
        status: 'in_review',
        moderationNote: null,
      },
      limit: 1,
      overrideAccess: true,
      user: session.user,
    })
    const post = updated.docs[0]
    if (!post) {
      return NextResponse.json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'This post is not editable or does not belong to you.' } }, { status: 404 })
    }

    return NextResponse.json({
      data: {
        id: post.id,
        slug: post.slug,
        status: post.status,
        message: 'Your updated contribution has been resubmitted for review.',
      },
    })
  } catch (error) {
    console.error('Community post edit failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to update this contribution right now.' } }, { status: 503 })
  }
}
