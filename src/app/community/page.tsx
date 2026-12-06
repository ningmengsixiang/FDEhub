import Link from 'next/link'
import { ContentCard } from '@/components/ContentCard'
import { EmptyState } from '@/components/EmptyState'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'
import { listPublicItems } from '@/server/public-listing'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'FDE 社区｜FDEhub' }

export default async function CommunityPage() {
  const items = await listPublicItems('community-posts')
  return (
    <SiteShell>
      <SectionHero
        eyebrow="FDE COMMUNITY"
        title="工程师共同成长的地方"
        description="分享工程实践、复盘业务交付、讨论系统架构，让经验成为可以复用的社区资产。"
      />
      <section className="site-shell page-content">
        <div className="section-actions">
          <p className="site-muted">公开内容由社区会员投稿，经审核后展示。</p>
          <Link className="site-button site-button-primary" href="/community/submit">发布内容</Link>
        </div>
        {items.length ? (
          <div className="content-grid">
            {items.map((item) => (
              <ContentCard key={item.id} item={{
                href: `/community/${encodeURIComponent(item.slug || String(item.id))}`,
                eyebrow: (item.topic || 'COMMUNITY').toUpperCase(),
                title: item.title,
                summary: item.summary || '',
              }} />
            ))}
          </div>
        ) : <EmptyState title="社区内容正在生长" description="登录成为会员后，你可以提交工程实践、案例复盘和技术讨论。" />}
      </section>
    </SiteShell>
  )
}
