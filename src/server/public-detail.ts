import type { Where } from 'payload'
import { getPayloadClient } from './get-payload'

export type PublicSection = 'academy' | 'engineering' | 'delivery' | 'resources' | 'community'

export type PublicDetail = {
  id: string | number
  title: string
  slug?: string
  summary?: string
  excerpt?: string
  body?: unknown
  problem?: unknown
  solution?: unknown
  implementation?: unknown
  steps?: Array<Record<string, unknown>>
  risks?: Array<Record<string, unknown>>
  prerequisites?: Array<Record<string, unknown>>
  outcomes?: Array<Record<string, unknown>>
  scope?: string
  industry?: string
  caseKind?: string
  resourceKind?: string
  sourceUrl?: string
  versionLabel?: string
  licenseName?: string
  licenseStatus?: string
  securityReviewedAt?: string
  downloadable?: boolean
  author?: unknown
  publishedAt?: string
}

function collectionFor(section: PublicSection) {
  const map = {
    academy: 'content',
    engineering: 'playbooks',
    delivery: 'cases',
    resources: 'resources',
    community: 'community-posts',
  } as const
  return map[section]
}

export async function getPublicDetail(
  section: PublicSection,
  slug: string,
): Promise<PublicDetail | null> {
  const payload = await getPayloadClient()
  const clauses: Where[] = [{ slug: { equals: slug } }]

  if (section === 'community') {
    clauses.push({ status: { equals: 'published' } })
  } else {
    clauses.push(
      { _status: { equals: 'published' } },
      { editorialStatus: { equals: 'published' } },
      { publishedAt: { less_than_equal: new Date().toISOString() } },
    )
  }

  if (section === 'delivery') {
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

  const result = await payload.find({
    collection: collectionFor(section),
    where: { and: clauses },
    limit: 1,
    depth: 2,
    overrideAccess: false,
  })

  return result.docs[0]
    ? result.docs[0] as unknown as PublicDetail
    : null
}
