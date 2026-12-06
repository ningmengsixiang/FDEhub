import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

const postSchema = z.object({
  postType: z.enum(['practice', 'discussion', 'case', 'resource']),
  title: z.string().trim().min(8).max(120),
  topic: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(20).max(500),
  body: z.record(z.string(), z.unknown()).refine(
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
    const where = auth.user?.collection === 'members'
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
      data: result.docs.map((post) => ({
        id: post.id,
        slug: post.slug,
        postType: post.postType,
        title: post.title,
        topic: post.topic,
        summary: post.summary,
        author: post.author,
        status: post.status,
        publishedAt: post.publishedAt,
        ...(auth.user?.collection === 'members' && String(post.author) === String(auth.user.id)
          ? { moderationNote: post.moderationNote }
          : {}),
      })),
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
  let body: unknown
  try {
    body = await request.json()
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
    if (!auth.user || auth.user.collection !== 'members') {
      return NextResponse.json(
        { error: { code: 'AUTH_REQUIRED', message: 'Please sign in with a verified member account.' } },
        { status: 401 },
      )
    }

    const post = await payload.create({
      collection: 'community-posts',
      data: parsed.data,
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
