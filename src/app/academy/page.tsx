import Link from 'next/link'
import { ContentCard } from '@/components/ContentCard'
import { EmptyState } from '@/components/EmptyState'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'
import { listPublicItems } from '@/server/public-listing'

type PageArgs = { searchParams: Promise<{ q?: string }> }

export const dynamic = 'force-dynamic'

export default async function AcademyPage({ searchParams }: PageArgs) {
  const { q = '' } = await searchParams
  const items = await listPublicItems('content', q.trim().slice(0, 100))
  return (
    <SiteShell>
      <SectionHero
        eyebrow="FDE ACADEMY"
        title="FDE 学院"
        description="从业务理解、需求发现到 AI 工程能力，系统构建前沿部署工程师的核心知识体系。"
      />
      <section className="site-shell page-content">
        <form className="listing-search" action="/academy">
          <input type="search" name="q" defaultValue={q} placeholder="搜索文章、技术主题或关键词" aria-label="搜索知识内容" />
          <button className="site-button site-button-primary" type="submit">搜索</button>
        </form>
        {items.length ? (
          <div className="content-grid">
            {items.map((item) => (
              <ContentCard key={item.id} item={{
                href: `/academy/${encodeURIComponent(item.slug || String(item.id))}`,
                eyebrow: 'KNOWLEDGE',
                title: item.title,
                summary: item.excerpt || item.summary || '',
                meta: item.publishedAt ? new Date(item.publishedAt).toLocaleDateString('zh-CN') : undefined,
              }} />
            ))}
          </div>
        ) : (
          <EmptyState title={q ? '没有找到匹配内容' : '知识内容正在整理中'} />
        )}
        <p className="listing-back"><Link href="/">返回首页</Link></p>
      </section>
    </SiteShell>
  )
}
