import type { MetadataRoute } from 'next'
import type { Where } from 'payload'
import { getPayloadClient } from '@/server/get-payload'

export const revalidate = 3600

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
    const payload = await getPayloadClient()
    const publishedCourses = await payload.find({
      collection: 'courses',
      where: { status: { equals: 'published' } },
      pagination: false,
      sort: '-publishedAt',
      depth: 0,
      overrideAccess: true,
    })
    for (const course of publishedCourses.docs) {
      entries.push({
        url: `${base}/academy/courses/${course.id}`,
        lastModified: course.publishedAt ? new Date(course.publishedAt) : now,
        changeFrequency: 'monthly',
        priority: 0.7,
      })
    }
    for (const section of sections) {
      let page = 1
      let hasNextPage = true
      while (hasNextPage) {
        const clauses: Where[] = section.collection === 'community-posts'
          ? [{ status: { equals: 'published' } }]
          : [
              { _status: { equals: 'published' } },
              { editorialStatus: { equals: 'published' } },
              { publishedAt: { less_than_equal: new Date().toISOString() } },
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
            url: `${base}/${section.segment}/${encodeURIComponent(item.slug)}`,
            lastModified:
              typeof item.updatedAt === 'string'
                ? new Date(item.updatedAt)
                : typeof item.publishedAt === 'string'
                  ? new Date(item.publishedAt)
                  : now,
            changeFrequency: 'monthly',
            priority: 0.6,
          })
        }

        hasNextPage = Boolean(result.hasNextPage)
        page += 1
      }
    }
  } catch (error) {
    console.error('Sitemap content query failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
  }

  return entries
}
