import type { MetadataRoute } from 'next'
import { unstable_cache } from 'next/cache'
import type { Where } from 'payload'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

const baseURL = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

const staticPaths = [
  '/',
  '/about',
  '/academy',
  '/engineering',
  '/delivery',
  '/resources',
  '/community',
  '/consulting',
]

const prototypeDetailPaths = [
  '/engineering/agent-production',
  '/engineering/rag-evaluation',
  '/engineering/enterprise-api-integration',
  '/engineering/discovery-workshop',
  '/engineering/observability-postmortem',
  '/engineering/ai-security-governance',
  '/delivery/enterprise-knowledge-agent',
  '/delivery/operations-agent-workflow',
  '/delivery/legacy-system-integration',
  '/delivery/field-service-assistant',
  '/resources/fde-discovery-checklist',
  '/resources/agent-production-checklist',
  '/resources/docker-deployment-template',
  '/resources/agent-project-doc-template',
  '/resources/solution-review-template',
  '/resources/incident-postmortem-template',
]

const sections = [
  { segment: 'academy', collection: 'content' as const },
  { segment: 'engineering', collection: 'playbooks' as const },
  { segment: 'delivery', collection: 'cases' as const },
  { segment: 'resources', collection: 'resources' as const },
  { segment: 'community', collection: 'community-posts' as const },
]

type CachedSitemapEntry = {
  path: string
  lastModified: string | null
  priority: number
}

const getCachedSitemapEntries = unstable_cache(
  async (): Promise<CachedSitemapEntry[]> => {
    const payload = await getPayloadClient()
    const now = new Date().toISOString()
    const entries: CachedSitemapEntry[] = []

    const publishedCourses = await payload.find({
      collection: 'courses',
      where: {
        and: [
          { status: { equals: 'published' } },
          { publishedAt: { less_than_equal: now } },
        ],
      },
      pagination: false,
      sort: '-publishedAt',
      depth: 0,
      overrideAccess: true,
    })
    for (const course of publishedCourses.docs) {
      entries.push({
        path: `/academy/courses/${course.id}`,
        lastModified: course.publishedAt || course.updatedAt || null,
        priority: 0.7,
      })
    }

    for (const section of sections) {
      let page = 1
      let hasNextPage = true
      while (hasNextPage) {
        const clauses: Where[] = section.collection === 'community-posts'
          ? [
              { status: { equals: 'published' } },
              { publishedAt: { less_than_equal: now } },
            ]
          : [
              { _status: { equals: 'published' } },
              { editorialStatus: { equals: 'published' } },
              { publishedAt: { less_than_equal: now } },
            ]

        if (section.collection === 'cases') {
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
          collection: section.collection,
          where: { and: clauses },
          page,
          limit: 100,
          sort: '-updatedAt',
          depth: 0,
          overrideAccess: false,
        })

        for (const document of result.docs) {
          const item = document as unknown as Record<string, unknown>
          if (typeof item.slug !== 'string' || !item.slug) continue
          entries.push({
            path: `/${section.segment}/${encodeURIComponent(item.slug)}`,
            lastModified:
              typeof item.updatedAt === 'string'
                ? item.updatedAt
                : typeof item.publishedAt === 'string'
                  ? item.publishedAt
                  : null,
            priority: 0.6,
          })
        }

        hasNextPage = Boolean(result.hasNextPage)
        page += 1
      }
    }

    return entries
  },
  ['fdehub-sitemap-cms-entries-v1'],
  { revalidate: 3600, tags: ['sitemap-cms-entries'] },
)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = baseURL()
  const now = new Date()
  const entries: MetadataRoute.Sitemap = [...staticPaths, ...prototypeDetailPaths].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: path === '/' ? 'daily' : 'weekly',
    priority: path === '/' ? 1 : prototypeDetailPaths.includes(path) ? 0.55 : 0.75,
  }))

  try {
    const cachedEntries = await getCachedSitemapEntries()
    for (const item of cachedEntries) {
      entries.push({
        url: `${base}${item.path}`,
        lastModified: item.lastModified ? new Date(item.lastModified) : now,
        changeFrequency: 'monthly',
        priority: item.priority,
      })
    }
  } catch (error) {
    console.error('Sitemap content query failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
  }

  return entries
}
