import type { Where } from 'payload'
import {
  prototypeCaseCatalog,
  prototypePlaybookCatalog,
  prototypeResourceCatalog,
} from './prototype-catalog'
import { getPayloadClient } from './get-payload'

export type PublicSection = 'academy' | 'engineering' | 'delivery' | 'resources' | 'community'

export type PrototypeSection = {
  heading: string
  body?: string
  items?: string[]
  code?: boolean
}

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
  prototypeSections?: PrototypeSection[]
  prototypeMeta?: string
  prototypeEyebrow?: string
  prototypePrinciple?: string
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

function getPrototypeDetail(section: PublicSection, slug: string): PublicDetail | null {
  if (section === 'delivery') {
    const item = prototypeCaseCatalog[slug as keyof typeof prototypeCaseCatalog]
    if (!item) return null
    return {
      id: 'prototype-' + slug,
      slug,
      title: item.title,
      summary: item.summary,
      caseKind: item.category.includes('SIMULATED') ? 'simulated' : 'reference_analysis',
      industry: item.meta,
      prototypeEyebrow: item.category,
      prototypeMeta: item.meta,
      prototypeSections: item.sections.map(([heading, body]) => ({ heading, body })),
    }
  }

  if (section === 'engineering') {
    const item = prototypePlaybookCatalog[slug as keyof typeof prototypePlaybookCatalog]
    if (!item) return null
    return {
      id: 'prototype-' + slug,
      slug,
      title: item.title,
      summary: item.summary,
      scope: item.level,
      prototypeEyebrow: item.category,
      prototypeMeta: item.level + ' · ' + item.reading,
      prototypePrinciple: item.principle,
      prototypeSections: item.sections.map(([heading, body]) => ({ heading, body })),
    }
  }

  if (section === 'resources') {
    const item = prototypeResourceCatalog[slug as keyof typeof prototypeResourceCatalog]
    if (!item) return null
    return {
      id: 'prototype-' + slug,
      slug,
      title: item.title,
      summary: item.summary,
      resourceKind: item.type.toLowerCase().replaceAll(' ', '_'),
      licenseName: item.meta,
      versionLabel: '1.0',
      prototypeEyebrow: item.type,
      prototypeMeta: item.meta,
      prototypeSections: item.body.map(([heading, body]) => ({ heading, body, code: true })),
    }
  }

  return null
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

  return (result.docs[0] as unknown as PublicDetail | undefined)
    || getPrototypeDetail(section, slug)
}
