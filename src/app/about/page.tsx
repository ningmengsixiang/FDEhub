import Link from 'next/link'
import { SiteShell } from '@/components/SiteShell'

export const metadata = { title: '关于 FDEhub｜连接技术与业务' }

const principles = [
  '以真实业务问题定义技术工作的价值',
  '以工程标准保障 AI 系统可部署、可运营',
  '以开放协作沉淀可复用的知识与方案',
  '以结果和长期价值衡量交付质量',
]
const phases = [
  ['01 · DISCOVER','发现问题','理解行业、用户、流程、约束和成功指标。'],
  ['02 · DESIGN','设计方案','定义系统边界、数据路径、架构和实施计划。'],
  ['03 · DEPLOY','构建部署','完成集成、评测、安全、上线和验收。'],
  ['04 · IMPROVE','持续改进','通过监控、反馈和复盘推动迭代优化。'],
]

export default function AboutPage() {
  return (
    <SiteShell>
      <section className="page-hero"><div className="wrap">
        <div className="breadcrumbs"><Link href="/">首页</Link><span>/</span><span>关于我们</span></div>
        <p className="eyebrow">ABOUT FDEHUB</p>
        <h1>连接技术与业务，<br />让 AI 真正进入生产现场。</h1>
        <p className="lead">FDEhub 聚焦 Forward Deployed Engineer（前沿部署工程师）能力建设，连接业务理解、AI 工程、企业集成和现场交付，帮助实践者把技术能力转化为真实业务价值。</p>
      </div></section>
      <section className="section"><div className="wrap grid two">
        <div><p className="eyebrow">OUR MISSION</p><h2>让解决问题成为核心能力。</h2><p className="lead">我们相信，下一代技术人才不仅需要构建系统的能力，还需要走进业务现场，理解问题、推动协作，并对最终结果负责。</p></div>
        <div className="content-card"><h3>FDEhub 的核心主张</h3><ul className="checklist">{principles.map((item) => <li key={item}><span className="material-symbols-rounded">check_circle</span><span>{item}</span></li>)}</ul></div>
      </div></section>
      <section className="section alt"><div className="wrap">
        <div className="section-title"><h2>一个完整的 FDE 能力闭环</h2><p>从理解现场到持续运营，建立端到端的实践能力。</p></div>
        <div className="grid four">{phases.map(([eyebrow,title,summary]) => <article className="content-card" key={title}><span className="pill orange">{eyebrow}</span><h3>{title}</h3><p>{summary}</p></article>)}</div>
      </div></section>
      <section className="section"><div className="wrap join-banner">
        <div><span className="cyber-label">BUILD THE FUTURE WITH US</span><h2>从学习者、实践者到共建者。</h2><p>加入 FDEhub，与更多工程师共同完善 FDE 知识与交付生态。</p></div>
        <Link className="site-button site-button-primary" href="/register">加入我们 ↗</Link>
      </div></section>
    </SiteShell>
  )
}
