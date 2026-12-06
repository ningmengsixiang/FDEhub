import Link from 'next/link'
import { ContentCard } from '@/components/ContentCard'
import { SiteShell } from '@/components/SiteShell'

const sections = [
  {
    href: '/academy',
    eyebrow: '01 / DISCOVER',
    title: 'FDE 学院',
    summary: '建立业务理解、需求发现、产品判断与 FDE 核心能力。',
  },
  {
    href: '/engineering',
    eyebrow: '02 / DESIGN & BUILD',
    title: '工程实践',
    summary: '以 Playbook 沉淀架构设计、Agent 工程、集成部署和质量验证。',
  },
  {
    href: '/delivery',
    eyebrow: '03 / DELIVER',
    title: '交付中心',
    summary: '围绕行业问题、解决方案和工程交付形成可验证的案例资产。',
  },
  {
    href: '/resources',
    eyebrow: '04 / OPERATE',
    title: '资源中心',
    summary: '管理工具、模板、Skills、技术资源与持续改进方法。',
  },
  {
    href: '/community',
    eyebrow: 'JOIN THE NETWORK',
    title: 'FDE 社区',
    summary: '分享经验、讨论方案、共同完善面向真实业务问题的工程方法。',
  },
  {
    href: '/consulting',
    eyebrow: 'WORK WITH US',
    title: '咨询与合作',
    summary: '让企业问题进入专业的方案设计与工程交付流程。',
  },
]

export default function HomePage() {
  return (
    <SiteShell>
      <section className="site-shell home-hero">
        <div className="home-hero-copy">
          <p className="site-eyebrow">THE OPERATING HUB FOR FORWARD DEPLOYED ENGINEERS</p>
          <h1>Build. Deploy.<br /><span>Deliver.</span></h1>
          <p className="site-lead">
            从业务问题到生产级 AI 解决方案。FDEhub 连接知识学习、工程实践、交付案例与专业协作，
            帮助工程师把技术真正带进业务现场。
          </p>
          <div className="actions">
            <Link className="site-button site-button-primary" href="/academy">开始探索</Link>
            <Link className="site-button" href="/consulting">企业合作</Link>
          </div>
        </div>
        <div className="home-hero-orbit" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit-core"><span>FDE</span><small>ENGINEERING LOOP</small></div>
          <i className="orbit-node node-one" /><i className="orbit-node node-two" /><i className="orbit-node node-three" />
        </div>
      </section>
      <section className="site-shell home-section">
        <div className="section-heading">
          <div>
            <p className="site-eyebrow">THE FDE DELIVERY LOOP</p>
            <h2>以交付为核心，连接技术与业务</h2>
          </div>
          <p>从发现问题到持续运营，形成可验证、可复用、可持续改进的工程闭环。</p>
        </div>
        <div className="content-grid home-grid">
          {sections.map((section) => <ContentCard key={section.href} item={section} />)}
        </div>
      </section>
      <section className="site-shell home-cta">
        <div>
          <p className="site-eyebrow">JOIN THE NETWORK</p>
          <h2>让专业经验成为可复用的工程资产</h2>
          <p>与正在解决真实业务问题的工程师一起学习、实践和交付。</p>
        </div>
        <Link className="site-button site-button-primary" href="/register">加入 FDEhub ↗</Link>
      </section>
    </SiteShell>
  )
}
