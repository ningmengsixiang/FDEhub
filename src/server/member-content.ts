import type { Payload, Where } from 'payload'
import { isMemberContentType, type MemberContentType } from './member-content-types'

export type PublicMemberContent = {
  id: string
  slug: string | null
  title: string
  summary: string
}

function publicContentWhere(type: MemberContentType, ids: string[]): Where {
  const clauses: Where[] = [{ id: { in: ids.map(Number) } }]

  if (type === 'community-posts') {
    clauses.push({ status: { equals: 'published' } })
  } else if (type === 'courses') {
    clauses.push(
      { status: { equals: 'published' } },
      { isFree: { equals: true } },
    )
  } else {
    clauses.push(
      { _status: { equals: 'published' } },
      { editorialStatus: { equals: 'published' } },
      { publishedAt: { less_than_equal: new Date().toISOString() } },
    )
    if (type === 'cases') {
      clauses.push({
        or: [
          { caseKind: { not_equals: 'real_authorized' } },
          {
            and: [
              { authorizationStatus: { equals: 'authorized' } },
              { redactionStatus: { equals: 'complete' } },
            ],
          },
        ],
      })
    }
  }

  return { and: clauses }
}

export async function findPublicMemberContent(
  payload: Payload,
  type: MemberContentType,
  ids: string[],
): Promise<Map<string, PublicMemberContent>> {
  const uniqueIDs = [...new Set(ids.filter((value) => /^[1-9]\d{0,9}$/.test(value)))]
  if (!uniqueIDs.length) return new Map()

  const result = await payload.find({
    collection: type,
    where: publicContentWhere(type, uniqueIDs),
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })

  return new Map(result.docs.map((doc) => {
    const value = doc as unknown as Record<string, unknown>
    const id = String(value.id)
    const title = typeof value.title === 'string' ? value.title : '未命名内容'
    const summary = typeof value.summary === 'string'
      ? value.summary
      : typeof value.excerpt === 'string'
        ? value.excerpt
        : ''
    return [id, {
      id,
      slug: typeof value.slug === 'string' ? value.slug : null,
      title,
      summary,
    }]
  }))
}

export async function resolvePublicMemberContent(
  payload: Payload,
  type: unknown,
  id: string,
): Promise<PublicMemberContent | null> {
  if (!isMemberContentType(type) || !/^[1-9]\d{0,9}$/.test(id)) return null
  const records = await findPublicMemberContent(payload, type, [id])
  return records.get(id) || null
}
