import { ContentCard } from '@/components/ContentCard'
import { EmptyState } from '@/components/EmptyState'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'
import { listPublicItems } from '@/server/public-listing'

type PageArgs = { searchParams: Promise<{ q?: string }> }

export const dynamic = 'force-dynamic'

export default async function ResourcesPage({ searchParams }: PageArgs) {
  const { q = '' } = await searchParams
  const items = await listPublicItems('resources', q.trim().slice(0, 100))
  return (
    <SiteShell>
      <SectionHero
        eyebrow="RESOURCE CENTER"
        title="工具与资源"
        description="汇集经过整理的工程工具、模板、Skills、检查清单和官方技术文档。"
      />
      <section className="site-shell page-content">
        <form className="listing-search" action="/resources">
          <input type="search" name="q" defaultValue={q} placeholder="搜索工具、模板或资源" aria-label="搜索资源" />
          <button className="site-button site-button-primary" type="submit">搜索</button>
        </form>
        {items.length ? (
          <div className="content-grid">
            {items.map((item) => (
              <ContentCard key={item.id} item={{
                href: `/resources/${encodeURIComponent(item.slug || String(item.id))}`,
                eyebrow: (item.resourceKind || 'RESOURCE').replaceAll('_', ' ').toUpperCase(),
                title: item.title,
                summary: item.summary || '',
                meta: item.versionLabel,
              }} />
            ))}
          </div>
        ) : <EmptyState title={q ? '没有找到匹配资源' : '资源正在整理中'} />}
      </section>
    </SiteShell>
  )
}
