import { ContentCard } from '@/components/ContentCard'
import { EmptyState } from '@/components/EmptyState'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'
import { listPublicItems } from '@/server/public-listing'

type PageArgs = { searchParams: Promise<{ q?: string }> }

export const dynamic = 'force-dynamic'

export default async function DeliveryPage({ searchParams }: PageArgs) {
  const { q = '' } = await searchParams
  const items = await listPublicItems('cases', q.trim().slice(0, 100))
  return (
    <SiteShell>
      <SectionHero
        eyebrow="DELIVERY CENTER"
        title="交付中心"
        description="查看业务场景、方案设计和生产实施路径。真实客户案例只有在授权与脱敏完成后才会公开。"
      />
      <section className="site-shell page-content">
        <form className="listing-search" action="/delivery">
          <input type="search" name="q" defaultValue={q} placeholder="搜索行业、问题或解决方案" aria-label="搜索交付案例" />
          <button className="site-button site-button-primary" type="submit">搜索</button>
        </form>
        {items.length ? (
          <div className="content-grid">
            {items.map((item) => (
              <ContentCard key={item.id} item={{
                href: `/delivery/${encodeURIComponent(item.slug || String(item.id))}`,
                eyebrow: item.caseKind === 'simulated' ? 'SIMULATED CASE' : 'CASE STUDY',
                title: item.title,
                summary: item.summary || '',
                tags: item.industry ? [item.industry] : [],
              }} />
            ))}
          </div>
        ) : <EmptyState title={q ? '没有找到匹配案例' : '交付案例正在整理中'} />}
      </section>
    </SiteShell>
  )
}
