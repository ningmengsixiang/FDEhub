import Link from 'next/link'
import { ContentCard } from '@/components/ContentCard'
import { CourseCard } from '@/components/CourseCard'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'
import { listPublicItems } from '@/server/public-listing'
import { listPublishedCourses } from '@/server/public-courses'

type PageArgs = { searchParams: Promise<{ q?: string }> }

const topics = [
  ['FDE Fundamentals','FDE 是什么？从软件工程师到前沿部署工程师','从职责、能力、协作方式和交付过程理解 FDE 的岗位与工程价值。','/engineering/discovery-workshop'],
  ['AI Engineering','企业 AI Agent 从 PoC 到生产','理解模型、工具、评测、安全、监控与部署之间的工程联系。','/engineering/agent-production'],
  ['Enterprise Integration','企业系统集成与身份权限设计','API、数据映射、身份认证、访问控制与审计的关键实践。','/engineering/enterprise-api-integration'],
  ['Production Engineering','生产环境可观测性与故障排查','日志、指标、追踪、告警和复盘如何支撑长期运行。','/engineering/observability-postmortem'],
  ['Career Development','FDE 工程师学习路线图','从软件工程基础到客户场景理解、系统交付与沟通协作。','/community'],
  ['AI Engineering','RAG 系统的质量评估方法','从检索、生成、数据权限、评测集和人工反馈建立质量闭环。','/engineering/rag-evaluation'],
]

const filters = [
  ['全部',''],['FDE 基础','FDE'],['AI 工程','AI'],['企业集成','企业集成'],['生产部署','生产部署'],['职业发展','职业发展'],
] as const

export const dynamic = 'force-dynamic'

export default async function AcademyPage({ searchParams }: PageArgs) {
  const { q = '' } = await searchParams
  const [items, courses] = await Promise.all([
    listPublicItems('content', q.trim().slice(0, 100)),
    listPublishedCourses(9, q.trim()),
  ])
  const fallbackTopics = topics.filter((topic) => topic.join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <SiteShell>
      <SectionHero eyebrow="FDE KNOWLEDGE" title="知识中心" description="围绕 FDE 的核心能力建立结构化知识体系，让学习路径清晰，让工程问题有据可查。" />
      {courses.length ? (
        <section className="section academy-courses-section">
          <div className="wrap">
            <div className="section-title"><div><span className="cyber-label">FREE LEARNING PATHS</span><h2>免费课程</h2><p>加入课程后可同步学习进度，视频、图文与外部课程统一学习。</p></div><span className="course-section-note">ALL COURSES ARE FREE</span></div>
            <div className="grid three">{courses.map((course) => <CourseCard key={course.id} course={course} />)}</div>
          </div>
        </section>
      ) : null}
      <section className="section">
        <div className="wrap">
          <form className="search listing-search" action="/academy" method="get">
            <input type="search" name="q" defaultValue={q} placeholder="搜索知识、技术主题或关键词" aria-label="搜索知识内容" />
            <button className="site-button site-button-primary" type="submit">搜索</button>
          </form>
          <div className="filters" aria-label="知识分类">
            {filters.map(([label, keyword]) => <Link className={q === keyword ? 'filter-chip active' : 'filter-chip'} href={keyword ? `/academy?q=${encodeURIComponent(keyword)}` : '/academy'} key={label}>{label}</Link>)}
          </div>
          <div className="section-title"><h2>精选知识专题</h2><p>从基础认知到企业级 AI 工程实践。</p></div>
          <div className="grid three">
            {items.length ? items.map((item) => (
              <ContentCard key={item.id} item={{
                href: `/academy/${encodeURIComponent(item.slug || String(item.id))}`,
                eyebrow: 'KNOWLEDGE',
                title: item.title,
                summary: item.excerpt || item.summary || '',
                meta: item.publishedAt ? new Date(item.publishedAt).toLocaleDateString('zh-CN') : undefined,
              }} />
            )) : fallbackTopics.length ? fallbackTopics.map(([eyebrow,title,summary,href]) => (
              <ContentCard key={title} item={{ href, eyebrow, title, summary }} />
            )) : <div className="empty-state">没有找到符合条件的内容，请调整关键词或清除搜索。</div>}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="wrap join-banner">
          <div><span className="cyber-label">LEARN · BUILD · DELIVER</span><h2>把知识转化成真实工程能力。</h2><p>从基础认知进入工程实践，再通过案例和项目持续验证。</p></div>
          <Link className="site-button site-button-primary" href="/engineering">进入工程实践 ↗</Link>
          <Link className="site-button" href="/community">加入开发者社区</Link>
        </div>
      </section>
    </SiteShell>
  )
}
