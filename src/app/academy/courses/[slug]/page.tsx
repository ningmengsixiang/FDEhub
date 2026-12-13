import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CourseEnrollButton } from '@/components/CourseEnrollButton'
import { SiteShell } from '@/components/SiteShell'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'
type PageArgs = { params: Promise<{ slug: string }> }

export default async function CourseDetailPage({ params }: PageArgs) {
  const { slug } = await params
  const payload = await getPayloadClient()
  const courseResult = await payload.find({
    collection: 'courses',
    where: { and: [{ slug: { equals: decodeURIComponent(slug) } }, { status: { equals: 'published' } }, { priceType: { equals: 'free' } }] },
    limit: 1, depth: 1, overrideAccess: false,
  })
  const course = courseResult.docs[0]
  if (!course) notFound()

  const [sectionsResult, lessonsResult] = await Promise.all([
    payload.find({ collection: 'course-sections', where: { and: [{ course: { equals: course.id } }, { status: { equals: 'published' } }] }, sort: 'sortOrder', limit: 200, depth: 0, overrideAccess: false }),
    payload.find({ collection: 'course-lessons', where: { and: [{ course: { equals: course.id } }, { status: { equals: 'published' } }] }, sort: 'sortOrder', limit: 1000, depth: 0, overrideAccess: false }),
  ])
  const sections = sectionsResult.docs
  const lessons = lessonsResult.docs
  const lessonsBySection = new Map<string, typeof lessons>()
  for (const lesson of lessons) {
    const sectionId = String(typeof lesson.section === 'object' ? lesson.section.id : lesson.section)
    lessonsBySection.set(sectionId, [...(lessonsBySection.get(sectionId) || []), lesson])
  }
  const cover = typeof course.coverImage === 'object' && course.coverImage && course.coverImage.isPublic && course.coverImage.scanStatus === 'clean' ? course.coverImage.url : null

  return <SiteShell>
    <section className="page-hero"><div className="wrap">
      <div className="breadcrumbs"><Link href="/">首页</Link><span>/</span><Link href="/academy">FDE 学院</Link><span>/</span><Link href="/academy/courses">课程目录</Link><span>/</span><span>{course.title}</span></div>
      <p className="eyebrow">FDE ACADEMY · COURSE</p>
      <h1>{course.title}</h1>
      <p className="lead">{course.summary}</p>
      <div className="article-meta"><span>{course.level === 'beginner' ? '入门' : course.level === 'intermediate' ? '进阶' : '高级'}</span><span>{course.instructorName || 'FDEhub 学院'}</span><span>{course.durationMinutes || '—'} 分钟</span><span>{lessons.length} 个课时</span><span>免费</span></div>
      <div className="action-row"><CourseEnrollButton courseId={course.id} /><Link className="site-button" href="/academy/courses">返回课程目录</Link></div>
    </div></section>
    <section className="section"><div className="wrap course-detail-layout">
      <article className="course-overview">
        {cover ? <img className="course-detail-cover" src={cover} alt={course.title} /> : <div className="course-detail-cover course-card-cover-placeholder"><span className="material-symbols-rounded">school</span></div>}
        <div className="section-title"><h2>课程介绍</h2><p>通过结构化章节与课时，逐步掌握关键知识和实践方法。</p></div>
        <div className="course-facts"><div><strong>{sections.length}</strong><span>课程章节</span></div><div><strong>{lessons.length}</strong><span>学习课时</span></div><div><strong>100%</strong><span>免费开放</span></div></div>
      </article>
      <aside className="course-syllabus">
        <div className="course-syllabus-heading"><span className="cyber-label">COURSE CONTENTS</span><h2>课程大纲</h2></div>
        {sections.length ? sections.map((section, index) => {
          const sectionLessons = lessonsBySection.get(String(section.id)) || []
          return <section className="course-syllabus-section" key={section.id}>
            <h3><span>{String(index + 1).padStart(2, '0')}</span>{section.title}</h3>
            {section.description ? <p>{section.description}</p> : null}
            <ol>{sectionLessons.map((lesson) => <li key={lesson.id}><span className="material-symbols-rounded">{lesson.lessonType === 'video' ? 'play_circle' : lesson.lessonType === 'external' ? 'open_in_new' : 'article'}</span><span>{lesson.title}</span><small>{lesson.durationMinutes ? lesson.durationMinutes + ' 分钟' : lesson.lessonType === 'video' ? '视频' : lesson.lessonType === 'external' ? '外部课程' : '图文'}</small><Link href={'/academy/courses/' + encodeURIComponent(course.slug) + '/lessons/' + encodeURIComponent(String(lesson.id))} aria-label={'学习：' + lesson.title}>学习 ↗</Link></li>)}</ol>
          </section>
        }) : <div className="empty-state"><p>课程章节正在编排中。</p></div>}
      </aside>
    </div></section>
  </SiteShell>
}
