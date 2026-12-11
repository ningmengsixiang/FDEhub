import Link from 'next/link'
import { SiteShell } from '@/components/SiteShell'
import { listPublicItems } from '@/server/public-listing'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'FDE 社区｜FDEhub' }

const topics = [
  ['AI ENGINEERING','企业 Agent 从 PoC 到生产，最容易被忽视的工程环节','围绕评测、权限、可观测性、回滚与持续运营建立讨论框架。','/engineering','进入工程实践'],
  ['FIELD DELIVERY','如何把客户现场的问题转化为可验收的交付目标','讨论需求发现、价值指标、范围管理和验收标准之间的关系。','/delivery','查看交付案例'],
]

export default async function CommunityPage() {
  const items = await listPublicItems('community-posts')
  return (
    <SiteShell>
      <section className="page-hero"><div className="wrap">
        <div className="breadcrumbs"><Link href="/">首页</Link><span>/</span><span>社区</span></div>
        <p className="eyebrow">FDE COMMUNITY · BUILD TOGETHER</p>
        <h1>让经验流动，让解决方案落地。</h1>
        <p className="lead">这里连接懂业务、懂技术、能交付的实践者。围绕真实场景分享经验、协作解决问题，把个体经验沉淀为可复用的工程能力。</p>
        <div className="action-row">
          <Link className="site-button site-button-primary" href="/register">申请加入社区</Link>
          <Link className="site-button" href="/engineering">浏览工程实践</Link>
          <Link className="site-button" href="/community/submit">发布内容</Link>
        </div>
      </div></section>
      <section className="section"><div className="wrap">
        <div className="section-title"><h2>社区协作方式</h2><p>从问题讨论到项目共创，形成可持续的实践网络。</p></div>
        <div className="grid three">
          <article className="content-card"><div className="icon-tile"><span className="material-symbols-rounded">forum</span></div><p className="eyebrow">DISCUSS</p><h3>场景与问题讨论</h3><p>拆解企业真实需求、技术难点和实施约束，用结构化讨论找到可执行的下一步。</p></article>
          <article className="content-card"><div className="icon-tile"><span className="material-symbols-rounded">groups</span></div><p className="eyebrow">COLLABORATE</p><h3>跨角色协作</h3><p>连接 FDE、产品、架构、数据与行业专家，围绕共同目标组织短周期协作。</p></article>
          <article className="content-card"><div className="icon-tile"><span className="material-symbols-rounded">inventory_2</span></div><p className="eyebrow">CONTRIBUTE</p><h3>知识与资产沉淀</h3><p>将可公开的方案、模板、工具和复盘整理为知识资产，帮助后来者少走弯路。</p></article>
        </div>
      </div></section>
      <section className="section alt"><div className="wrap">
        <div className="section-title"><h2>近期讨论主题</h2><p>以真实问题为起点，持续积累可迁移的解决方案。</p></div>
        <div className="grid two">
          {topics.map(([eyebrow,title,summary,href,action]) => (
            <Link className="content-card" href={href} key={title}>
              <span className="pill orange">{eyebrow}</span><h3>{title}</h3><p>{summary}</p><span className="link">{action} →</span>
            </Link>
          ))}
        </div>
      </div></section>
      <section className="section"><div className="wrap">
        <div className="section-title"><h2>社区动态</h2><p>公开内容由社区会员投稿，经审核后展示。</p></div>
        <div className="community-feed">
          {items.length ? items.map((item) => (
            <article className="community-post-card" key={item.id}>
              <div className="community-post-meta"><span className="pill orange">{item.topic || 'COMMUNITY'}</span><time>{item.publishedAt ? new Date(item.publishedAt).toLocaleDateString('zh-CN') : ''}</time></div>
              <h3><Link href={`/community/${encodeURIComponent(item.slug || String(item.id))}`}>{item.title}</Link></h3>
              <p>{item.summary || ''}</p>
              {item.authorId && /^[1-9]\d{0,9}$/.test(String(item.authorId)) ? (
                <Link className="community-post-author-link" href={`/community/members/${encodeURIComponent(String(item.authorId))}`}>
                  作者：{item.authorName || '查看会员主页'} ↗
                </Link>
              ) : null}
              <Link className="detail-link link" href={`/community/${encodeURIComponent(item.slug || String(item.id))}`}>阅读内容 ↗</Link>
            </article>
          )) : <div className="empty-state">社区正在积累第一批公开内容。欢迎注册会员并分享你的工程经验。</div>}
        </div>
        <div className="action-row"><Link className="site-button site-button-primary" href="/community/submit">分享第一条经验 ↗</Link></div>
      </div></section>
      <section className="section"><div className="wrap join-banner">
        <div><span className="cyber-label">JOIN THE NETWORK</span><h2>和一群愿意把事情做成的人一起成长。</h2><p>提交你的专业方向与兴趣领域，开启 FDEhub 社区之旅。</p></div>
        <Link className="site-button site-button-primary" href="/register">加入 FDEhub ↗</Link>
      </div></section>
    </SiteShell>
  )
}
