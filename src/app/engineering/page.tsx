import Link from 'next/link'
import { ContentCard } from '@/components/ContentCard'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'
import { listPublicItems } from '@/server/public-listing'

type PageArgs = { searchParams: Promise<{ q?: string }> }

const phases = [
  ['01 / DELIVERY PHASE','Discovery','业务访谈、流程梳理、问题定义与价值判断。'],
  ['02 / DELIVERY PHASE','Solution Design','系统边界、架构权衡、数据流和集成方案。'],
  ['03 / DELIVERY PHASE','Build & Evaluate','AI 辅助构建、自动化测试、模型与系统评测。'],
  ['04 / DELIVERY PHASE','Production','部署、可观测性、安全、可靠性和持续改进。'],
]
const guides = [
  ['PRACTICE GUIDE','AI Agent 生产部署检查清单','模型配置、工具权限、密钥管理、日志、评测、回滚和监控。','agent-production'],
  ['PRACTICE GUIDE','企业 RAG 系统评估与上线','数据源盘点、切分策略、检索评估、权限隔离与质量验收。','rag-evaluation'],
  ['PRACTICE GUIDE','企业 API 集成与身份认证','认证协议、权限边界、接口契约、重试策略和审计日志。','enterprise-api-integration'],
  ['PRACTICE GUIDE','FDE 项目发现工作坊','用户访谈、业务流程、问题优先级、PoC 假设与成功指标。','discovery-workshop'],
  ['PRACTICE GUIDE','生产环境监控和故障复盘','日志、指标、追踪、SLO、告警分级和复盘模板。','observability-postmortem'],
  ['PRACTICE GUIDE','AI 应用安全与数据治理','数据分类、最小权限、提示注入风险和敏感数据处理。','ai-security-governance'],
]
const filters = [['全部指南',''],['AI Agent','AI Agent'],['企业集成','企业集成'],['项目发现','项目发现'],['生产运营','生产运营']] as const

export const dynamic = 'force-dynamic'

export default async function EngineeringPage({ searchParams }: PageArgs) {
  const { q = '' } = await searchParams
  const items = await listPublicItems('playbooks', q.trim().slice(0, 100))
  return (
    <SiteShell>
      <SectionHero eyebrow="ENGINEERING PLAYBOOKS" title="工程实践" description="不只告诉你是什么，更关注如何做、如何验证，以及哪些风险需要提前控制。" />
      <section className="section"><div className="wrap">
        <div className="section-title"><h2>FDE 交付生命周期</h2><p>以交付任务组织实践指南，帮助团队建立可复用的方法。</p></div>
        <div className="grid four">
          {phases.map(([eyebrow,title,summary]) => <article className="content-card" key={title}><p className="eyebrow">{eyebrow}</p><h3>{title}</h3><p>{summary}</p></article>)}
        </div>
        <div className="section-title top-gap"><h2>热门工程指南</h2><p>每份指南应包含适用范围、前置条件、步骤、验证方式和风险。</p></div>
        <form className="search listing-search" action="/engineering" method="get">
          <input type="search" name="q" defaultValue={q} placeholder="搜索实践指南或技术主题" aria-label="搜索工程实践" />
          <button className="site-button site-button-primary" type="submit">搜索指南</button>
        </form>
        <div className="filters" aria-label="工程实践分类">
          {filters.map(([label,keyword]) => <Link className={q === keyword ? 'filter-chip active' : 'filter-chip'} href={keyword ? `/engineering?q=${encodeURIComponent(keyword)}` : '/engineering'} key={label}>{label}</Link>)}
        </div>
        <div className="grid two">
          {items.length ? items.map((item) => (
            <ContentCard key={item.id} item={{
              href: `/engineering/${encodeURIComponent(item.slug || String(item.id))}`,
              eyebrow: 'PLAYBOOK',
              title: item.title,
              summary: item.summary || item.topic || '',
              meta: item.versionLabel ? `V${item.versionLabel}` : undefined,
            }} />
          )) : guides.filter((guide) => guide.join(' ').toLowerCase().includes(q.trim().toLowerCase())).map(([eyebrow,title,summary,slug]) => (
            <ContentCard key={slug} item={{href:`/engineering/${slug}`,eyebrow,title,summary}} />
          ))}
        </div>
      </div></section>
      <section className="section"><div className="wrap join-banner">
        <div><span className="cyber-label">FROM PRACTICE TO PRODUCTION</span><h2>遇到现场问题？从标准流程开始，再共同完善方案。</h2><p>通过专业交流把通用方法转化为适合实际业务约束的交付路径。</p></div>
        <Link className="site-button site-button-primary" href="/consulting">获得专业支持 ↗</Link>
        <Link className="site-button" href="/resources">查看工程模板</Link>
      </div></section>
    </SiteShell>
  )
}
