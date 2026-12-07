import Link from 'next/link'
import { ContentCard } from '@/components/ContentCard'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'
import { listPublicItems } from '@/server/public-listing'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'FDE 社区｜FDEhub' }

const topics = [
  ['AI ENGINEERING','企业 Agent 从 PoC 到生产，最容易被忽视的工程环节','围绕评测、权限、可观测性、回滚与持续运营建立讨论框架。','/engineering'],
  ['FIELD DELIVERY','如何把客户现场的问题转化为可验收的交付目标','讨论需求发现、价值指标、范围管理和验收标准之间的关系。','/delivery'],
]

export default async function CommunityPage() {
  const items = await listPublicItems('community-posts')
  return (
    <SiteShell>
      <SectionHero eyebrow="FDE COMMUNITY" title="工程师共同成长的地方" description="从经验分享、技术讨论到项目共创，形成可持续的实践网络。" />
      <section className="section"><div className="wrap">
        <div className="grid three">
          <article className="content-card"><span className="icon-tile"><span className="material-symbols-rounded">forum</span></span><p className="eyebrow">DISCUSS</p><h3>场景与问题讨论</h3><p>拆解企业真实需求、技术难点和实施约束，用结构化讨论找到可执行的下一步。</p></article>
          <article className="content-card"><span className="icon-tile"><span className="material-symbols-rounded">groups</span></span><p className="eyebrow">COLLABORATE</p><h3>跨角色协作</h3><p>连接 FDE、产品、架构、数据与行业专家，围绕共同目标组织短周期协作。</p></article>
          <article className="content-card"><span className="icon-tile"><span className="material-symbols-rounded">inventory_2</span></span><p className="eyebrow">CONTRIBUTE</p><h3>知识与资产沉淀</h3><p>将可公开的方案、模板、工具和复盘整理为知识资产，帮助后来者少走弯路。</p></article>
        </div>
      </div></section>
      <section className="section alt"><div className="wrap">
        <div className="section-title"><h2>近期讨论主题</h2><p>以真实问题为起点，持续积累可迁移的解决方案。</p></div>
        <div className="grid two">
          {topics.map(([eyebrow,title,summary,href]) => <article className="content-card" key={title}><span className="pill orange">{eyebrow}</span><h3>{title}</h3><p>{summary}</p><Link className="link" href={href}>查看相关内容 ↗</Link></article>)}
        </div>
      </div></section>
      <section className="section"><div className="wrap">
        <div className="section-title"><h2>社区动态</h2><p>公开内容由社区会员投稿，经审核后展示。</p></div>
        <div className="section-actions"><p className="hint">分享工程实践、案例复盘、工具资源和技术讨论。</p><Link className="site-button site-button-primary" href="/community/submit">发布内容 ↗</Link></div>
        {items.length ? <div className="grid three">{items.map((item) => (
          <ContentCard key={item.id} item={{href:`/community/${encodeURIComponent(item.slug || String(item.id))}`,eyebrow:(item.topic || 'COMMUNITY').toUpperCase(),title:item.title,summary:item.summary || ''}} />
        ))}</div> : <p className="hint">社区内容正在生长。登录成为会员后，你可以提交工程实践、案例复盘和技术讨论。</p>}
      </div></section>
      <section className="section"><div className="wrap join-banner">
        <div><span className="cyber-label">JOIN THE NETWORK</span><h2>和一群愿意把事情做成的人一起成长。</h2><p>提交你的专业方向与兴趣领域，开启 FDEhub 社区之旅。</p></div>
        <Link className="site-button site-button-primary" href="/register">加入 FDEhub ↗</Link>
      </div></section>
    </SiteShell>
  )
}
