import Link from 'next/link'
import { SiteShell } from '@/components/SiteShell'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

export default async function CourseCatalogPage() {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'courses',
    where: { and: [{ status: { equals: 'published' } }, { priceType: { equals: 'free' } }] },
    sort: '-publishedAt',
    limit: 100,
    depth: 1,
    overrideAccess: false,
  })

  return <SiteShell>
    <section className="page-hero"><div className="wrap">
      <div className="breadcrumbs"><Link href="/">首页</Link><span>/</span><Link href="/academy">FDE 学院</Link><span>/</span><span>免费课程</span></div>
      <p className="eyebrow">FDE ACADEMY · COURSES</p>
      <h1>系统学习，<br />构建可交付的工程能力。</h1>
      <p className="lead">围绕 FDE 核心能力组织免费课程，从基础知识到企业级工程实践，循序渐进地完成学习。</p>
      <div className="action-row"><Link className="site-button" href="/academy">返回知识中心</Link><span className="pill orange">V1.0 全部免费</span></div>
    </div></section>
    <section className="section"><div className="wrap">
      <div className="section-title"><h2>课程目录</h2><p>当前共收录 {result.docs.length} 门已发布课程。</p></div>
      {result.docs.length ? <div className="grid three">{result.docs.map((course) => {
        const cover = typeof course.coverImage === 'object' && course.coverImage && course.coverImage.isPublic && course.coverImage.scanStatus === 'clean' ? course.coverImage.url : null
        return <article className="course-card" key={course.id}>
          {cover ? <div className="course-card-cover"><img src={cover} alt="" loading="lazy" /></div> : <div className="course-card-cover course-card-cover-placeholder"><span className="material-symbols-rounded">school</span><span>FDEhub Academy</span></div>}
          <div className="course-card-body">
            <div className="course-card-meta"><span>{course.level === 'beginner' ? '入门' : course.level === 'intermediate' ? '进阶' : '高级'}</span><span>免费课程</span></div>
            <h3>{course.title}</h3><p>{course.summary}</p>
            <div className="course-card-foot"><span>{course.instructorName || 'FDEhub 学院'}{course.durationMinutes ? ' · ' + course.durationMinutes + ' 分钟' : ''}</span><Link href={'/academy/courses/' + encodeURIComponent(course.slug)}>查看课程 <span aria-hidden="true">↗</span></Link></div>
          </div>
        </article>
      })}</div> : <div className="empty-state"><h2>课程正在准备中</h2><p>课程内容上线后，会在这里展示课程简介、章节与课时。</p><Link className="site-button" href="/academy">浏览知识专题</Link></div>}
    </div></section>
  </SiteShell>
}
