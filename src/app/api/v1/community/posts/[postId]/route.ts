import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { getPayloadClient } from '@/server/get-payload'
import { getActiveMember } from '@/server/member-session'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ postId: string }> }

const noStoreHeaders = { 'Cache-Control': 'private, no-store, max-age=0' }

function isValidPostReference(value: string): boolean {
  return value.length > 0 && value.length <= 160 && !/[\\/\\\\\\u0000-\\u001F]/.test(value)
}

function relationshipID(value: unknown): string | number | null {
  if (typeof value === 'string' || typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id
    if (typeof id === 'string' || typeof id === 'number') return id
  }
  return null
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { postId: reference } = await context.params
  if (!isValidPostReference(reference)) {
    return NextResponse.json(
      { error: { code: 'INVALID_POST_REFERENCE', message: 'Post reference is invalid.' } },
      { status: 400, headers: noStoreHeaders },
    )
  }

  try {
    const session = await getActiveMember(request).catch(() => null)
    const payload = session?.payload || await getPayloadClient()
    const identifierClauses: Where[] = [{ slug: { equals: reference } }]
    if (/^[1-9]\\d{0,9}$/.test(reference)) {
      identifierClauses.push({ id: { equals: Number(reference) } })
    }

    const publicVisibility: Where = {
      and: [
        { status: { equals: 'published' } },
        { publishedAt: { less_than_equal: new Date().toISOString() } },
      ],
    }
    const visibilityClauses: Where[] = [publicVisibility]
    if (session) visibilityClauses.push({ author: { equals: session.user.id } })

    const result = await payload.find({
      collection: 'community-posts',
      where: {
        and: [
          { or: identifierClauses },
          { or: visibilityClauses },
        ],
      },
      page: 1,
      limit: 1,
      depth: 1,
      overrideAccess: false,
      user: session?.user || undefined,
    })
    const post = result.docs[0] as unknown as Record<string, unknown> | undefined
    if (!post) {
      return NextResponse.json(
        { error: { code: 'RESOURCE_NOT_FOUND', message: 'Community post not found.' } },
        { status: 404, headers: noStoreHeaders },
      )
    }

    const authorID = relationshipID(post.author)
    const isOwnPost = Boolean(session && authorID !== null && String(authorID) === String(session.user.id))
    const publishedAt = typeof post.publishedAt === 'string' ? post.publishedAt : null
    const publishedAtTime = publishedAt ? Date.parse(publishedAt) : Number.NaN
    const isPubliclyPublished =
      post.status === 'published' &&
      Number.isFinite(publishedAtTime) &&
      publishedAtTime <= Date.now()

    // Do not rely on query construction alone: enforce the visibility boundary
    // again before serializing fields returned from the CMS.
    if (!isPubliclyPublished && !isOwnPost) {
      return NextResponse.json(
        { error: { code: 'RESOURCE_NOT_FOUND', message: 'Community post not found.' } },
        { status: 404, headers: noStoreHeaders },
      )
    }

    const author = post.author && typeof post.author === 'object'
      ? post.author as Record<string, unknown>
      : null

    return NextResponse.json({
      data: {
        id: post.id,
        slug: post.slug,
        postType: post.postType,
        title: post.title,
        topic: post.topic,
        summary: post.summary,
        body: post.body,
        author: {
          id: authorID,
          ...(typeof author?.displayName === 'string' ? { displayName: author.displayName } : {}),
          ...(typeof author?.jobTitle === 'string' ? { jobTitle: author.jobTitle } : {}),
        },
        status: post.status,
        publishedAt,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
        ...(isOwnPost && typeof post.moderationNote === 'string'
          ? { moderationNote: post.moderationNote }
          : {}),
      },
    }, { headers: noStoreHeaders })
  } catch (error) {
    console.error('Community post detail failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.json(
      { error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to load this community post.' } },
      { status: 503, headers: noStoreHeaders },
    )
  }
}
