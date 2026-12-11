import Link from 'next/link'
import { SiteShell } from '@/components/SiteShell'
import { CourseCard } from '@/components/CourseCard'
import { listPublishedCourses } from '@/server/public-courses'

const featureCards = [
  {
    href: '/engineering/agent-production',
    art: 'art-agent',
    icon: 'deployed_code',
    tag: '工程实践',
    title: '企业级 AI Agent 部署实战指南',
    description: '从架构到落地的完整实践路径',
    label: 'ENGINEERING',
    views: '12.5k',
    date: '3 天前',
  },
  {
    href: '/engineering/rag-evaluation',
    art: 'art-rag',
    icon: 'cloud',
    tag: '技术指南',
    title: 'RAG 系统的工程化实践',
    description: '构建高质量知识库的最佳实践',
    label: 'TECH GUIDE',
    views: '8.3k',
    date: '1 天前',
  },
  {
    href: '/delivery',
    art: 'art-enterprise',
    icon: 'monitoring',
    tag: '案例分析',
    title: 'FDE 助力制造业数字化转型',
    description: '打造智能制造新范式',
    label: 'CASE STUDY',
    views: '6.7k',
    date: '2 天前',
  },
  {
    href: '/academy',
    art: 'art-future',
    icon: 'public',
    tag: '行业洞察',
    title: 'AI 时代下的 FDE 发展趋势',
    description: '未来五年，FDE 的新视野',
    label: 'INDUSTRY INSIGHT',
    views: '5.2k',
    date: '3 天前',
  },
]

const centers = [
  { href: '/academy', icon: 'school', title: 'FDE Academy', summary: '学习成长 · 能力提升' },
  { href: '/engineering', icon: 'code', title: 'Engineering Hub', summary: '技术指南 · 工程实践' },
  { href: '/delivery', icon: 'work', title: 'Delivery Center', summary: '项目交付 · 方案落地' },
  { href: '/resources', icon: 'deployed_code', title: 'Resource Center', summary: '工具资源 · 开源项目' },
  { href: '/community', icon: 'groups', title: 'FDE Community', summary: '交流分享 · 共同成长' },
  { href: '/consulting', icon: 'star', title: 'Opportunity Hub', summary: '合作机会 · 职业发展' },
]

const deliverySteps = [
  { href: '/academy', number: '01 / DISCOVER', icon: 'travel_explore', title: '发现业务问题', description: '理解用户、流程、系统和业务约束，定义真正值得解决的问题与成功指标。', link: '知识与方法' },
  { href: '/engineering', number: '02 / DESIGN', icon: 'architecture', title: '设计解决方案', description: '明确系统边界、数据流、模型与工具契约，形成可验证的实施路径。', link: '工程实践' },
  { href: '/delivery', number: '03 / BUILD & DEPLOY', icon: 'deployed_code', title: '构建并交付', description: '完成集成、评测、安全、部署和验收，让方案真正进入业务流程。', link: '交付案例' },
  { href: '/resources', number: '04 / OPERATE', icon: 'monitor_heart', title: '运营与持续改进', description: '通过观测、反馈、复盘和标准资产沉淀，持续改善系统质量与业务价值。', link: '工具与资源' },
]

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const courses = await listPublishedCourses(3)
  return (
    <SiteShell>
      <section className="cyber-hero">
        <div className="city-art" aria-hidden="true">
          <div className="planet" />
          <div className="cityline cityline-back" />
          <div className="cityline cityline-front" />
          <div className="orbital" />
          <div className="hero-sparks" />
        </div>
        <div className="cyber-wrap hero-content">
          <p className="cyber-kicker">The Operating Platform for Forward Deployed Engineers</p>
          <h1>Build. Deploy. <span>Deliver.</span></h1>
          <p className="hero-sub">从业务问题到生产级 AI 解决方案，掌握 FDE 的完整工程能力。</p>
          <form className="cyber-search" action="/academy" method="get">
            <span className="material-symbols-rounded" aria-hidden="true">search</span>
            <input name="q" aria-label="搜索 FDE 相关内容" placeholder="搜索工程实践、部署方案、技术问题…" />
            <button type="submit" aria-label="搜索"><span className="material-symbols-rounded" aria-hidden="true">arrow_forward</span></button>
          </form>
          <div className="hot-search">
            <span><span className="material-symbols-rounded" aria-hidden="true">local_fire_department</span>热门搜索：</span>
            <Link href="/academy?q=AI+Agent">AI Agent</Link>
            <Link href="/academy?q=RAG">RAG</Link>
            <Link href="/engineering">企业集成</Link>
            <Link href="/engineering">部署指南</Link>
            <Link href="/resources">架构设计</Link>
          </div>
        </div>
      </section>

      <section className="cyber-wrap center-grid" aria-label="FDEhub 产品中心">
        {centers.map((center) => (
          <Link className="center-card" href={center.href} key={center.href}>
            <span className="material-symbols-rounded" aria-hidden="true">{center.icon}</span>
            <div><h3>{center.title}</h3><p>{center.summary}</p></div>
            <span className="material-symbols-rounded card-arrow" aria-hidden="true">chevron_right</span>
          </Link>
        ))}
      </section>

      {courses.length ? (
        <section className="cyber-wrap course-home-showcase">
          <div className="cyber-section-heading">
            <div><span className="cyber-label">LEARN WITH FDEHUB</span><h2>精选免费课程</h2><p>从 FDE 基础到生产级 AI 工程，用真实课程积累交付能力。</p></div>
            <Link href="/academy" className="cyber-more">全部课程 <span className="material-symbols-rounded" aria-hidden="true">arrow_forward</span></Link>
          </div>
          <div className="grid three">{courses.map((course) => <CourseCard key={course.id} course={course} />)}</div>
        </section>
      ) : null}

      <section className="cyber-wrap content-layout-home">
        <div className="featured-main">
          <div className="cyber-section-heading">
            <div><span className="cyber-label">FEATURED KNOWLEDGE</span><h2>精选内容</h2><p>深度工程实践，助力你的 FDE 成长之路</p></div>
            <Link href="/academy" className="cyber-more">查看更多 <span className="material-symbols-rounded" aria-hidden="true">arrow_forward</span></Link>
          </div>
          <div className="featured-cards">
            {featureCards.map((item) => (
              <Link className="feature-card" href={item.href} key={item.title}>
                <div className={`feature-art ${item.art}`}>
                  <span className="material-symbols-rounded" aria-hidden="true">{item.icon}</span><i>{item.label}</i>
                </div>
                <div className="feature-copy">
                  <span className="feature-tag">{item.tag}</span>
                  <h3>{item.title}</h3><p>{item.description}</p>
                  <div className="feature-meta">
                    <span><span className="material-symbols-rounded" aria-hidden="true">visibility</span>{item.views}</span>
                    <span><span className="material-symbols-rounded" aria-hidden="true">schedule</span>{item.date}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <aside className="cyber-side">
          <div className="side-panel">
            <div className="cyber-section-heading compact"><h2>最新动态</h2><Link href="/community" className="cyber-more">查看更多 →</Link></div>
            <Link className="news-row" href="/about">
              <span className="news-thumb thumb-launch"><span className="material-symbols-rounded" aria-hidden="true">rocket_launch</span></span>
              <span><b>FDEhub 1.0 正式发布</b><small>更强大的工程师成长平台</small></span><time>12-06</time>
            </Link>
            <Link className="news-row" href="/engineering">
              <span className="news-thumb thumb-guide"><span className="material-symbols-rounded" aria-hidden="true">architecture</span></span>
              <span><b>全新 AI 工程交付指南</b><small>从需求到部署的完整指南</small></span><time>12-05</time>
            </Link>
            <Link className="news-row" href="/community">
              <span className="news-thumb thumb-community"><span className="material-symbols-rounded" aria-hidden="true">groups</span></span>
              <span><b>FDE Community 开放招募</b><small>欢迎更多工程师加入我们</small></span><time>12-04</time>
            </Link>
          </div>
          <div className="workspace-panel">
            <div className="workspace-title"><span className="cyber-label">MY WORKSPACE</span><b>我的工作台</b></div>
            <div className="workspace-user">
              <div className="avatar">F</div>
              <div><b>你好，工程师！</b><small>继续你的 FDE 成长之旅</small></div>
              <Link href="/dashboard">进入工作台 →</Link>
            </div>
            <div className="workspace-stats">
              <div><b>12</b><small>学习任务</small></div><div><b>8</b><small>收藏内容</small></div><div><b>3</b><small>项目记录</small></div>
            </div>
          </div>
        </aside>
      </section>

      <section className="cyber-wrap delivery-loop" id="delivery-loop">
        <div className="cyber-section-heading">
          <div><span className="cyber-label">THE FDE DELIVERY LOOP</span><h2>以交付为核心，连接技术与业务</h2><p>从业务发现到生产运营，形成可验证、可复用、可持续改进的工程闭环。</p></div>
          <Link href="/engineering" className="cyber-more">探索工程实践 <span className="material-symbols-rounded" aria-hidden="true">arrow_forward</span></Link>
        </div>
        <div className="delivery-steps">
          {deliverySteps.map((step) => (
            <Link className="delivery-step" href={step.href} key={step.number}>
              <span className="delivery-step-no">{step.number}</span>
              <span className="material-symbols-rounded delivery-step-icon" aria-hidden="true">{step.icon}</span>
              <h3>{step.title}</h3><p>{step.description}</p>
              <span className="delivery-step-link">{step.link} <span className="material-symbols-rounded" aria-hidden="true">north_east</span></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="cyber-wrap join-banner">
        <div><span className="cyber-label">JOIN THE NETWORK</span><h2>成为更强的 FDE 工程师</h2><p>加入 FDEhub，与全球工程师一起成长</p></div>
        <Link href="/community" className="join-button">立即加入 <span className="material-symbols-rounded" aria-hidden="true">arrow_forward</span></Link>
        <div className="join-orbit" aria-hidden="true"><div className="join-core">FDE</div><span className="orbit-node" /><span className="orbit-node" /></div>
      </section>
    </SiteShell>
  )
}
