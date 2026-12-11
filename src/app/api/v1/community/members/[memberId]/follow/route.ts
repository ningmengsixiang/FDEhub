import { NextRequest, NextResponse } from 'next/server'
import type { Payload, Where } from 'payload'
import { getPayloadClient } from '@/server/get-payload'
import { getActiveMember } from '@/server/member-session'
import { checkRateLimit } from '@/server/rate-limit'

export const dynamic = 'force-dynamic'
type RouteContext = { params: Promise<{ memberId: string }> }

async function resolveMemberId(context: RouteContext): Promise<number | null> {
  const { memberId } = await context.params
  if (!/^[1-9]\d{0,9}$/.test(memberId)) return null
  const id = Number(memberId)
  return Number.isSafeInteger(id) ? id : null
}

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

async function findActiveMember(payload: Payload, memberId: number) {
  const result = await payload.find({
    collection: 'members',
    where: { and: [{ id: { equals: memberId } }, { status: { equals: 'active' } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return result.docs[0] || null
}

async function countFollows(payload: Payload, memberId: number) {
  const [followers, following] = await Promise.all([
    payload.find({
      collection: 'member-follows',
      where: { followed: { equals: memberId } },
      page: 1,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'member-follows',
      where: { follower: { equals: memberId } },
      page: 1,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
  ])
  return { followerCount: followers.totalDocs, followingCount: following.totalDocs }
}

export async function GET(request: NextRequest, context: RouteContext) {
  const memberId = await resolveMemberId(context)
  if (memberId === null) return NextResponse.json({ error: { code: 'INVALID_MEMBER_ID', message: 'Member ID is invalid.' } }, { status: 400 })

  try {
    const session = await getActiveMember(request).catch(() => null)
    const payload = session?.payload || await getPayloadClient()
    const member = await findActiveMember(payload, memberId)
    if (!member) return NextResponse.json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'Active member not found.' } }, { status: 404 })

    const counts = await countFollows(payload, memberId)
    let following = false
    if (session && String(session.user.id) !== String(memberId)) {
      const where: Where = {
        and: [
          { follower: { equals: session.user.id } },
          { followed: { equals: memberId } },
        ],
      }
      const own = await payload.find({
        collection: 'member-follows',
        where,
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      following = Boolean(own.docs[0])
    }

    return NextResponse.json({
      data: {
        member: {
          id: member.id,
          displayName: member.displayName,
          jobTitle: member.jobTitle || null,
          bio: member.bio || null,
        },
        ...counts,
        following,
        isSelf: Boolean(session && String(session.user.id) === String(memberId)),
      },
    })
  } catch (error) {
    console.error('Member follow state failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to load member follow information.' } }, { status: 503 })
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } }, { status: 403 })
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return NextResponse.json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in to follow a member.' } }, { status: 401 })

  const memberId = await resolveMemberId(context)
  if (memberId === null) return NextResponse.json({ error: { code: 'INVALID_MEMBER_ID', message: 'Member ID is invalid.' } }, { status: 400 })
  if (String(session.user.id) === String(memberId)) {
    return NextResponse.json({ error: { code: 'SELF_FOLLOW_NOT_ALLOWED', message: 'You cannot follow your own account.' } }, { status: 422 })
  }

  const rate = await checkRateLimit('member-follow:' + String(session.user.id), 60, 60 * 60 * 1000)
  if (rate.unavailable) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMIT_UNAVAILABLE', message: 'Rate limiting is temporarily unavailable.' } },
      { status: 503 },
    )
  }
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'You are following members too quickly.' } },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } },
    )
  }

  try {
    const target = await findActiveMember(session.payload, memberId)
    if (!target) return NextResponse.json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'Active member not found.' } }, { status: 404 })

    const where: Where = {
      and: [
        { follower: { equals: session.user.id } },
        { followed: { equals: memberId } },
      ],
    }
    const existing = await session.payload.find({
      collection: 'member-follows',
      where,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (!existing.docs[0]) {
      try {
        await session.payload.create({
          collection: 'member-follows',
          data: { follower: session.user.id, followed: memberId },
          overrideAccess: true,
        })
      } catch (createError) {
        const raced = await session.payload.find({
          collection: 'member-follows',
          where,
          limit: 1,
          depth: 0,
          overrideAccess: true,
        }).catch(() => ({ docs: [] }))
        if (!raced.docs[0]) throw createError
      }
    }

    const counts = await countFollows(session.payload, memberId)
    return NextResponse.json({ data: { following: true, alreadyFollowing: Boolean(existing.docs[0]), ...counts } })
  } catch (error) {
    console.error('Member follow create failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to follow this member.' } }, { status: 503 })
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } }, { status: 403 })
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return NextResponse.json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in to manage member follows.' } }, { status: 401 })

  const memberId = await resolveMemberId(context)
  if (memberId === null) return NextResponse.json({ error: { code: 'INVALID_MEMBER_ID', message: 'Member ID is invalid.' } }, { status: 400 })
  if (String(session.user.id) === String(memberId)) {
    return NextResponse.json({ error: { code: 'SELF_FOLLOW_NOT_ALLOWED', message: 'You cannot follow your own account.' } }, { status: 422 })
  }

  try {
    const where: Where = {
      and: [
        { follower: { equals: session.user.id } },
        { followed: { equals: memberId } },
      ],
    }
    const existing = await session.payload.find({
      collection: 'member-follows',
      where,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (existing.docs[0]) {
      await session.payload.delete({
        collection: 'member-follows',
        id: existing.docs[0].id,
        overrideAccess: true,
      })
    }
    const counts = await countFollows(session.payload, memberId)
    return NextResponse.json({ data: { following: false, deleted: Boolean(existing.docs[0]), ...counts } })
  } catch (error) {
    console.error('Member follow removal failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to unfollow this member.' } }, { status: 503 })
  }
}
