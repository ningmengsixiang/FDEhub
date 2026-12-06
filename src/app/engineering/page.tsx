import { ContentCard } from '@/components/ContentCard'
import { EmptyState } from '@/components/EmptyState'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'
import { listPublicItems } from '@/server/public-listing'

type PageArgs = { searchParams: Promise<{ q?: string }> }

export const dynamic = 'force-dynamic'

export default async function EngineeringPage({ searchParams }: PageArgs) {
  const { q = '' } = await searchParams
  const items = await listPublicItems('playbooks', q.trim().slice(0, 100))
  return (
    <SiteShell>
      <SectionHero
        eyebrow="ENGINEERING PLAYBOOKS"
        title="工程实践"
        description="沉淀可复用的实施步骤、验证标准和风险控制，让 AI 系统从 Demo 走向稳定生产。"
      />
      <section className="site-shell page-content">
        <form className="listing-search" action="/engineering">
          <input type="search" name="q" defaultValue={q} placeholder="搜索工程实践与交付指南" aria-label="搜索工程实践" />
          <button className="site-button site-button-primary" type="submit">搜索</button>
        </form>
        {items.length ? (
          <div className="content-grid">
            {items.map((item) => (
              <ContentCard key={item.id} item={{
                href: `/engineering/${encodeURIComponent(item.slug || String(item.id))}`,
                eyebrow: 'PLAYBOOK',
                title: item.title,
                summary: item.summary || item.topic || '',
                meta: item.versionLabel ? `V${item.versionLabel}` : undefined,
              }} />
            ))}
          </div>
        ) : <EmptyState title={q ? '没有找到匹配指南' : '工程实践内容正在准备中'} />}
      </section>
    </SiteShell>
  )
}
