import type { Where } from 'payload'
import { getPayloadClient } from './get-payload'

export type PublicCollection =
  | 'content'
  | 'playbooks'
  | 'cases'
  | 'resources'
  | 'community-posts'

export type PublicListingItem = {
  id: string | number
  title: string
  slug?: string
  summary?: string
  excerpt?: string
  topic?: string
  industry?: string
  resourceKind?: string
  caseKind?: string
  versionLabel?: string
  publishedAt?: string
  authorId?: string | number
  authorName?: string
  tags?: unknown[]
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

export async function listPublicItems(
  collection: PublicCollection,
  query = '',
): Promise<PublicListingItem[]> {
  const payload = await getPayloadClient()
  const clauses: Where[] = collection === 'community-posts'
    ? [
        { status: { equals: 'published' } },
        { publishedAt: { less_than_equal: new Date().toISOString() } },
      ]
    : [
        { _status: { equals: 'published' } },
        { editorialStatus: { equals: 'published' } },
        { publishedAt: { less_than_equal: new Date().toISOString() } },
      ]

  if (collection === 'cases') {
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

  if (query) {
    const searchFields: Record<PublicCollection, string[]> = {
      content: ['title', 'excerpt', 'slug'],
      playbooks: ['title', 'summary', 'slug'],
      cases: ['title', 'summary', 'industry'],
      resources: ['title', 'summary', 'resourceKind'],
      'community-posts': ['title', 'summary', 'topic'],
    }
    clauses.push({
      or: searchFields[collection].map((field) => ({ [field]: { like: query } })),
    })
  }

  const result = await payload.find({
    collection,
    where: { and: clauses },
    page: 1,
    limit: 30,
    sort: '-publishedAt',
    depth: 1,
    overrideAccess: false,
  })

  return result.docs.map((doc) => {
    const value = doc as unknown as Record<string, unknown>
    const author = value.author && typeof value.author === 'object'
      ? value.author as Record<string, unknown>
      : null
    const authorID = author?.id ?? value.author
    return {
      id: value.id as string | number,
      title: text(value.title) || 'Untitled',
      slug: text(value.slug),
      summary: text(value.summary),
      excerpt: text(value.excerpt),
      topic: text(value.topic),
      industry: text(value.industry),
      resourceKind: text(value.resourceKind),
      caseKind: text(value.caseKind),
      versionLabel: text(value.versionLabel),
      publishedAt: text(value.publishedAt),
      ...(typeof authorID === 'string' || typeof authorID === 'number' ? { authorId: authorID } : {}),
      ...(author && typeof author.displayName === 'string' ? { authorName: author.displayName } : {}),
      tags: Array.isArray(value.tags) ? value.tags : [],
    }
  })
}
