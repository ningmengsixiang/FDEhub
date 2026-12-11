import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { getActiveMember } from '@/server/member-session'
import { isSameOriginMutation } from '@/server/request-security'

export const dynamic = 'force-dynamic'
type RouteContext = { params: Promise<{ commentId: string }> }

export async function DELETE(request: NextRequest, context: RouteContext) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } }, { status: 403 })
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return NextResponse.json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in to remove your comment.' } }, { status: 401 })

  const { commentId: rawID } = await context.params
  if (!/^[1-9]\d{0,9}$/.test(rawID)) return NextResponse.json({ error: { code: 'INVALID_COMMENT_ID', message: 'Comment ID is invalid.' } }, { status: 400 })
  const commentId = Number(rawID)

  try {
    const where: Where = {
      and: [
        { id: { equals: commentId } },
        { member: { equals: session.user.id } },
        { status: { equals: 'pending' } },
      ],
    }
    const existing = await session.payload.find({
      collection: 'community-comments',
      where,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (!existing.docs[0]) return NextResponse.json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'Only your pending comments can be removed.' } }, { status: 404 })
    await session.payload.delete({ collection: 'community-comments', id: existing.docs[0].id, overrideAccess: true })
    return NextResponse.json({ data: { deleted: true } })
  } catch (error) {
    console.error('Community comment delete failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to remove this comment.' } }, { status: 503 })
  }
}
