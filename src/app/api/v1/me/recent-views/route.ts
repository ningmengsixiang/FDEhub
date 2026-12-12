import { NextRequest } from 'next/server'
import type { Payload, Where } from 'payload'
import { z } from 'zod'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'
import { isSameOriginMutation } from '@/server/request-security'
import { findPublicMemberContent, resolvePublicMemberContent, type PublicMemberContent } from '@/server/member-content'
import { getMemberContentHref, isMemberContentType, MEMBER_CONTENT_TYPES, type MemberContentType } from '@/server/member-content-types'

export const dynamic = 'force-dynamic'

const targetSchema = z.object({
  targetType: z.enum(MEMBER_CONTENT_TYPES),
  targetId: z.string().trim().regex(/^[1-9]\d{0,9}$/),
}).strict()

async function listPublicRecentViews(payload: Payload, records: Array<Record<string, unknown>>) {
  const grouped = new Map<MemberContentType, string[]>()
  for (const item of records) {
    const type = item.targetType
    const id = item.targetId
    if (!isMemberContentType(type) || typeof id !== 'string') continue
    const ids = grouped.get(type) || []
    ids.push(id)
    grouped.set(type, ids)
  }
  const resolved = new Map<MemberContentType, Map<string, PublicMemberContent>>()
  await Promise.all([...grouped.entries()].map(async ([type, ids]) => {
    resolved.set(type, await findPublicMemberContent(payload, type, ids))
  }))
  return records.flatMap((record) => {
    const type = record.targetType
    const id = record.targetId
    if (!isMemberContentType(type) || typeof id !== 'string') return []
    const current = resolved.get(type)?.get(id)
    if (!current) return []
    return [{
      id: record.id,
      targetType: type,
      targetId: id,
      title: current.title,
      summary: current.summary,
      slug: current.slug,
      viewedAt: record.viewedAt,
      href: getMemberContentHref(type, id, current.slug),
    }]
  })
}

export async function GET(request: NextRequest) {
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')

  try {
    const result = await session.payload.find({
      collection: 'member-recent-views',
      where: { member: { equals: session.user.id } },
      sort: '-viewedAt',
      page: 1,
      limit: 30,
      depth: 0,
      overrideAccess: false,
      user: session.user,
    })
    const items = await listPublicRecentViews(session.payload, result.docs as unknown as Array<Record<string, unknown>>)
    return apiSuccess(request.headers, { items, total: items.length })
  } catch (error) {
    console.error('Member recent views read failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to load recent browsing history.')
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return apiFailure(request.headers, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.')
  }

  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 2_000) return apiFailure(request.headers, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.')
    body = JSON.parse(raw)
  } catch {
    return apiFailure(request.headers, 400, 'INVALID_JSON', 'Request body must be valid JSON.')
  }
  const parsed = targetSchema.safeParse(body)
  if (!parsed.success) return apiFailure(request.headers, 422, 'VALIDATION_ERROR', 'Recent view target is invalid.', parsed.error.flatten().fieldErrors)

  try {
    const target = await resolvePublicMemberContent(session.payload, parsed.data.targetType, parsed.data.targetId)
    if (!target) return apiFailure(request.headers, 404, 'RESOURCE_NOT_FOUND', 'Only currently published content can be added to browsing history.')

    const where: Where = {
      and: [
        { member: { equals: session.user.id } },
        { targetType: { equals: parsed.data.targetType } },
        { targetId: { equals: parsed.data.targetId } },
      ],
    }
    const existing = await session.payload.find({
      collection: 'member-recent-views',
      where,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const viewedAt = new Date().toISOString()
    if (existing.docs[0]) {
      await session.payload.update({
        collection: 'member-recent-views',
        id: existing.docs[0].id,
        data: { targetSlug: target.slug, title: target.title, summary: target.summary, viewedAt },
        overrideAccess: true,
      })
    } else {
      try {
        await session.payload.create({
          collection: 'member-recent-views',
          data: {
            member: session.user.id,
            targetType: parsed.data.targetType,
            targetId: parsed.data.targetId,
            targetSlug: target.slug,
            title: target.title,
            summary: target.summary,
            viewedAt,
          },
          overrideAccess: true,
        })
      } catch (createError) {
        const raced = await session.payload.find({
          collection: 'member-recent-views',
          where,
          limit: 1,
          depth: 0,
          overrideAccess: true,
        }).catch(() => ({ docs: [] }))
        if (!raced.docs[0]) throw createError
        await session.payload.update({
          collection: 'member-recent-views',
          id: raced.docs[0].id,
          data: { targetSlug: target.slug, title: target.title, summary: target.summary, viewedAt },
          overrideAccess: true,
        })
      }
    }

    const latest = await session.payload.find({
      collection: 'member-recent-views',
      where: { member: { equals: session.user.id } },
      sort: '-viewedAt',
      page: 1,
      limit: 31,
      depth: 0,
      overrideAccess: true,
    })
    await Promise.all(latest.docs.slice(30).map((item) => session.payload.delete({
      collection: 'member-recent-views',
      id: item.id,
      overrideAccess: true,
    })))

    return apiSuccess(request.headers, { recorded: true, viewedAt })
  } catch (error) {
    console.error('Member recent view write failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to record this visit.')
  }
}


export async function DELETE(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')

  try {
    const existing = await session.payload.find({
      collection: 'member-recent-views',
      where: { member: { equals: session.user.id } },
      page: 1,
      limit: 30,
      depth: 0,
      overrideAccess: true,
    })
    await Promise.all(existing.docs.map((item) => session.payload.delete({
      collection: 'member-recent-views',
      id: item.id,
      overrideAccess: true,
    })))
    return apiSuccess(request.headers, { deleted: existing.docs.length })
  } catch (error) {
    console.error('Member recent views clear failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to clear recent browsing history.')
  }
}
