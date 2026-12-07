import Link from 'next/link'
import { ContentCard } from '@/components/ContentCard'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'
import { listPublicItems } from '@/server/public-listing'

type PageArgs = { searchParams: Promise<{ q?: string }> }

const sampleCases = [
  ['SIMULATED CASE','企业内部知识问答 Agent','从数据接入、检索质量、权限控制到评测与部署，演示完整企业知识助手构建路径。','发现问题 → 数据治理 → 检索架构 → 权限隔离 → 评测上线','enterprise-knowledge-agent'],
  ['REFERENCE ANALYSIS','将重复业务流程转化为 Agent 工作流','分析重复任务、工具接入、人机协作、异常处理和业务验收的设计框架。','流程梳理 → 工具定义 → 工作流编排 → 人工审核 → 效果验证','operations-agent-workflow'],
  ['ARCHITECTURE EXAMPLE','连接企业遗留系统与现代 AI 应用','讨论身份认证、数据映射、接口封装、操作审计和渐进式集成策略。','系统盘点 → 接口适配 → 权限治理 → 监控审计 → 分步替换','legacy-system-integration'],
  ['SIMULATED CASE','面向现场服务团队的智能知识助手','演示如何将现场 SOP、设备资料与工单信息整合为可检索、可追溯的辅助工具。','场景访谈 → 内容治理 → 移动端体验 → 检索评测 → 培训采用','field-service-assistant'],
]
const filters = [['全部案例',''],['AI Agent','AI Agent'],['企业集成','企业集成'],['现场服务','现场服务']] as const

export const dynamic = 'force-dynamic'

export default async function DeliveryPage({ searchParams }: PageArgs) {
  const { q = '' } = await searchParams
  const items = await listPublicItems('cases', q.trim().slice(0, 100))
  return (
    <SiteShell>
      <SectionHero eyebrow="CASE STUDIES" title="实战案例" description="通过问题背景、技术方案、实施路径和复盘总结，理解 FDE 如何把业务需求转化为可运行系统。" />
      <section className="section"><div className="wrap">
        <form className="search listing-search" action="/delivery" method="get">
          <input type="search" name="q" defaultValue={q} placeholder="搜索案例、行业或技术关键词" aria-label="搜索案例" />
          <button className="site-button site-button-primary" type="submit">搜索案例</button>
        </form>
        <div className="filters" aria-label="案例分类">
          {filters.map(([label,keyword]) => <Link className={q === keyword ? 'filter-chip active' : 'filter-chip'} href={keyword ? `/delivery?q=${encodeURIComponent(keyword)}` : '/delivery'} key={label}>{label}</Link>)}
        </div>
        <div className="grid two">
          {items.length ? items.map((item) => (
            <ContentCard key={item.id} item={{
              href: `/delivery/${encodeURIComponent(item.slug || String(item.id))}`,
              eyebrow: item.caseKind === 'simulated' ? 'SIMULATED CASE' : 'CASE STUDY',
              title: item.title,
              summary: item.summary || '',
              tags: item.industry ? [item.industry] : [],
            }} />
          )) : sampleCases.filter((entry) => entry.join(' ').toLowerCase().includes(q.trim().toLowerCase())).map(([eyebrow,title,summary,flow,slug]) => (
            <article className="content-card" key={slug}>
              <p className="eyebrow">{eyebrow}</p><h3>{title}</h3><p>{summary}</p><div className="case-flow">{flow}</div>
              <p className="hint">说明：这是原型中的演示/分析内容，不代表真实客户项目或实际业务结果。</p>
              <Link className="link" href={`/delivery/${slug}`}>查看完整案例 ↗</Link>
            </article>
          ))}
        </div>
      </div></section>
      <section className="section"><div className="wrap join-banner">
        <div><span className="cyber-label">BRING YOUR CHALLENGE</span><h2>你的业务场景，也可以成为下一份实践案例。</h2><p>与 FDE 社区分享问题、设计思路和复盘经验，推动解决方案持续沉淀。</p></div>
        <Link className="site-button site-button-primary" href="/consulting">讨论业务场景</Link>
        <Link className="site-button" href="/community/submit">分享案例</Link>
      </div></section>
    </SiteShell>
  )
}
