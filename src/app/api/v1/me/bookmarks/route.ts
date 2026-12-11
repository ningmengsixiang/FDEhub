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

async function parseTarget(request: NextRequest) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return { error: apiFailure(request.headers, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.') } as const
  }
  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 2_000) return { error: apiFailure(request.headers, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.') } as const
    body = JSON.parse(raw)
  } catch {
    return { error: apiFailure(request.headers, 400, 'INVALID_JSON', 'Request body must be valid JSON.') } as const
  }
  const parsed = targetSchema.safeParse(body)
  if (!parsed.success) {
    return { error: apiFailure(request.headers, 422, 'VALIDATION_ERROR', 'Bookmark target is invalid.', parsed.error.flatten().fieldErrors) } as const
  }
  return { data: parsed.data } as const
}

async function listPublicBookmarks(payload: Payload, records: Array<Record<string, unknown>>) {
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
      savedAt: record.savedAt,
      href: getMemberContentHref(type, id, current.slug),
    }]
  })
}

export async function GET(request: NextRequest) {
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')

  try {
    const params = request.nextUrl.searchParams
    const queryType = params.get('targetType')
    const queryId = params.get('targetId')
    const where: Where[] = [{ member: { equals: session.user.id } }]
    if (queryType || queryId) {
      if (!isMemberContentType(queryType) || !queryId || !/^[1-9]\d{0,9}$/.test(queryId)) {
        return apiFailure(request.headers, 422, 'VALIDATION_ERROR', 'Bookmark lookup target is invalid.')
      }
      where.push({ targetType: { equals: queryType } }, { targetId: { equals: queryId } })
    }

    const result = await session.payload.find({
      collection: 'member-bookmarks',
      where: { and: where },
      sort: '-savedAt',
      page: 1,
      limit: queryType ? 1 : 100,
      depth: 0,
      overrideAccess: false,
      user: session.user,
    })
    const items = await listPublicBookmarks(session.payload, result.docs as unknown as Array<Record<string, unknown>>)
    return apiSuccess(request.headers, { items, total: items.length, bookmarked: items.length > 0 })
  } catch (error) {
    console.error('Member bookmarks read failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to load your bookmarks.')
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')
  const parsed = await parseTarget(request)
  if ('error' in parsed) return parsed.error

  try {
    const target = await resolvePublicMemberContent(session.payload, parsed.data.targetType, parsed.data.targetId)
    if (!target) return apiFailure(request.headers, 404, 'RESOURCE_NOT_FOUND', 'Only currently published content can be bookmarked.')

    const where: Where = {
      and: [
        { member: { equals: session.user.id } },
        { targetType: { equals: parsed.data.targetType } },
        { targetId: { equals: parsed.data.targetId } },
      ],
    }
    const existing = await session.payload.find({
      collection: 'member-bookmarks',
      where,
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (existing.docs[0]) return apiSuccess(request.headers, { id: existing.docs[0].id, saved: true, alreadySaved: true })

    const count = await session.payload.find({
      collection: 'member-bookmarks',
      where: { member: { equals: session.user.id } },
      page: 1,
      limit: 201,
      depth: 0,
      overrideAccess: true,
    })
    if (count.docs.length >= 200) return apiFailure(request.headers, 409, 'BOOKMARK_LIMIT_REACHED', 'A member can save up to 200 bookmarks.')

    const savedAt = new Date().toISOString()
    try {
      const created = await session.payload.create({
        collection: 'member-bookmarks',
        data: {
          member: session.user.id,
          targetType: parsed.data.targetType,
          targetId: parsed.data.targetId,
          targetSlug: target.slug,
          title: target.title,
          summary: target.summary,
          savedAt,
        },
        overrideAccess: true,
      })
      return apiSuccess(request.headers, { id: created.id, saved: true, alreadySaved: false }, 201)
    } catch (createError) {
      const raced = await session.payload.find({
        collection: 'member-bookmarks',
        where,
        limit: 1,
        depth: 0,
        overrideAccess: true,
      }).catch(() => ({ docs: [] }))
      if (raced.docs[0]) return apiSuccess(request.headers, { id: raced.docs[0].id, saved: true, alreadySaved: true })
      throw createError
    }
  } catch (error) {
    console.error('Member bookmark save failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to save this bookmark.')
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
  }
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')
  const parsed = await parseTarget(request)
  if ('error' in parsed) return parsed.error

  try {
    const existing = await session.payload.find({
      collection: 'member-bookmarks',
      where: {
        and: [
          { member: { equals: session.user.id } },
          { targetType: { equals: parsed.data.targetType } },
          { targetId: { equals: parsed.data.targetId } },
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (!existing.docs[0]) return apiSuccess(request.headers, { deleted: false })
    await session.payload.delete({
      collection: 'member-bookmarks',
      id: existing.docs[0].id,
      overrideAccess: true,
    })
    return apiSuccess(request.headers, { deleted: true })
  } catch (error) {
    console.error('Member bookmark removal failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to remove this bookmark.')
  }
}
