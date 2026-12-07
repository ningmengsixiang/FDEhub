import Link from 'next/link'
import { ContentCard } from '@/components/ContentCard'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'
import { listPublicItems } from '@/server/public-listing'

type PageArgs = { searchParams: Promise<{ q?: string }> }

const sampleResources = [
  ['TEMPLATE','FDE 项目发现清单','访谈目标、业务流程、问题假设、成功指标与风险清单。','template'],
  ['CHECKLIST','AI Agent 上线前检查表','验证工具权限、密钥、安全策略、监控、评测和回滚方案。','checklist'],
  ['DEPLOYMENT','Docker 部署参考模板','容器构建、环境变量、健康检查和日志输出的示例结构。','deployment'],
  ['AGENT','Agent 项目文档模板','需求、系统边界、工具契约、评测和运行手册的文档起点。','agent'],
  ['TEMPLATE','技术方案评审模板','记录需求背景、架构选型、替代方案、风险和决策依据。','template'],
  ['CHECKLIST','生产故障复盘模板','时间线、影响范围、根因、修复动作和预防措施。','checklist'],
]
const filters = [['全部资源',''],['项目模板','项目模板'],['部署工具','部署工具'],['Agent / Skills','Agent'],['检查清单','检查清单']] as const

export const dynamic = 'force-dynamic'

export default async function ResourcesPage({ searchParams }: PageArgs) {
  const { q = '' } = await searchParams
  const items = await listPublicItems('resources', q.trim().slice(0, 100))
  return (
    <SiteShell>
      <SectionHero eyebrow="TOOLS & RESOURCES" title="工具资料" description="将分散的工程工具、模板、Skills 和技术文档整理成可发现、可评估、可复用的资料库。" />
      <section className="section"><div className="wrap">
        <form className="search listing-search" action="/resources" method="get">
          <input type="search" name="q" defaultValue={q} placeholder="搜索模板、工具或关键词" aria-label="搜索资源" />
          <button className="site-button site-button-primary" type="submit">搜索资源</button>
        </form>
        <div className="filters" aria-label="资源分类">
          {filters.map(([label,keyword]) => <Link className={q === keyword ? 'filter-chip active' : 'filter-chip'} href={keyword ? `/resources?q=${encodeURIComponent(keyword)}` : '/resources'} key={label}>{label}</Link>)}
        </div>
        <div className="grid three">
          {items.length ? items.map((item) => (
            <ContentCard key={item.id} item={{
              href: `/resources/${encodeURIComponent(item.slug || String(item.id))}`,
              eyebrow: (item.resourceKind || 'RESOURCE').replaceAll('_', ' ').toUpperCase(),
              title: item.title,
              summary: item.summary || '',
              meta: item.versionLabel,
            }} />
          )) : !q.trim() ? sampleResources.map(([eyebrow,title,summary,tag]) => (
            <article className="content-card" key={title}>
              <p className="eyebrow">{eyebrow}</p><h3>{title}</h3><p>{summary}</p><span className="pill">{tag}</span>
              <Link className="link" href="/community/submit">提交资源建议 ↗</Link>
            </article>
          ))}
        </div>
        <p className="hint" hidden={!q || items.length > 0}>没有找到符合条件的内容，请调整关键词或筛选分类。</p>
      </div></section>
      <section className="section"><div className="wrap join-banner">
        <div><span className="cyber-label">OPEN KNOWLEDGE ASSETS</span><h2>有用的工具和模板，值得被更多工程师复用。</h2><p>提交你维护的模板、工具和 Skills，补充版本、来源与使用说明。</p></div>
        <Link className="site-button site-button-primary" href="/community/submit">分享资源 ↗</Link>
        <Link className="site-button" href="/community">浏览社区</Link>
      </div></section>
    </SiteShell>
  )
}
