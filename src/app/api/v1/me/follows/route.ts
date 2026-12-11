import { NextRequest, NextResponse } from 'next/server'
import { getActiveMember } from '@/server/member-session'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const session = await getActiveMember(request).catch(() => null)
  if (!session) {
    return NextResponse.json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in with an active member account.' } }, { status: 401 })
  }

  const type = request.nextUrl.searchParams.get('type') || 'following'
  if (type !== 'following' && type !== 'followers') {
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'Type must be following or followers.' } }, { status: 422 })
  }

  const rawLimit = Number(request.nextUrl.searchParams.get('limit') || 50)
  const limit = Number.isSafeInteger(rawLimit) ? Math.max(1, Math.min(100, rawLimit)) : 50
  const collectionField = type === 'following' ? 'follower' : 'followed'
  const targetField = type === 'following' ? 'followed' : 'follower'

  try {
    const [result, count] = await Promise.all([
      session.payload.find({
        collection: 'member-follows',
        where: { [collectionField]: { equals: session.user.id } },
        sort: '-createdAt',
        page: 1,
        limit,
        depth: 1,
        overrideAccess: false,
        user: session.user,
      }),
      session.payload.find({
        collection: 'member-follows',
        where: { [collectionField]: { equals: session.user.id } },
        page: 1,
        limit: 1,
        depth: 0,
        overrideAccess: false,
        user: session.user,
      }),
    ])

    const items = result.docs.flatMap((record) => {
      const value = record[targetField]
      if (!value || typeof value !== 'object') return []
      const member = value as unknown as Record<string, unknown>
      if (member.status !== 'active') return []
      return [{
        id: member.id,
        displayName: member.displayName,
        jobTitle: member.jobTitle || null,
        bio: member.bio || null,
        followedAt: record.createdAt,
      }]
    })

    return NextResponse.json({
      data: {
        type,
        items,
        total: count.totalDocs,
        page: result.page,
        pageSize: result.limit,
        totalPages: result.totalPages,
      },
    })
  } catch (error) {
    console.error('Member follow list failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to load your follow list.' } }, { status: 503 })
  }
}
