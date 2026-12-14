import Link from 'next/link'
import { notFound } from 'next/navigation'
import { LexicalRenderer } from '@/components/LexicalRenderer'
import { LessonCompleteButton } from '@/components/LessonCompleteButton'
import { LessonViewTracker } from '@/components/LessonViewTracker'
import { VideoLessonPlayer } from '@/components/VideoLessonPlayer'
import { SiteShell } from '@/components/SiteShell'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'
type PageArgs = { params: Promise<{ slug: string; lessonId: string }> }

function safeHttpUrl(value: string | null | undefined) {
  if (!value) return null
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.toString() : null } catch { return null }
}

export default async function CourseLessonPage({ params }: PageArgs) {
  const { slug, lessonId } = await params
  const payload = await getPayloadClient()
  const courseResult = await payload.find({
    collection: 'courses',
    where: { and: [{ slug: { equals: decodeURIComponent(slug) } }, { status: { equals: 'published' } }] },
    limit: 1, depth: 0, overrideAccess: false,
  })
  const course = courseResult.docs[0]
  if (!course) notFound()
  const lessonResult = await payload.find({
    collection: 'course-lessons',
    where: { and: [{ id: { equals: lessonId } }, { course: { equals: course.id } }, { status: { equals: 'published' } }] },
    limit: 1, depth: 1, overrideAccess: false,
  })
  const lesson = lessonResult.docs[0]
  if (!lesson) notFound()
  const sequenceResult = await payload.find({
    collection: 'course-lessons',
    where: { and: [{ course: { equals: course.id } }, { status: { equals: 'published' } }] },
    sort: 'sortOrder',
    limit: 1000,
    depth: 0,
    overrideAccess: false,
  })
  const sequence = sequenceResult.docs
  const currentIndex = sequence.findIndex((item) => String(item.id) === String(lesson.id))
  const previousLesson = currentIndex > 0 ? sequence[currentIndex - 1] : null
  const nextLesson = currentIndex >= 0 && currentIndex < sequence.length - 1 ? sequence[currentIndex + 1] : null
  const videoUrl = safeHttpUrl(lesson.videoUrl)
  const externalUrl = safeHttpUrl(lesson.externalUrl)

  return <SiteShell>
    <LessonViewTracker lessonId={lesson.id} />
    <section className="page-hero"><div className="wrap">
      <div className="breadcrumbs"><Link href="/academy">FDE 学院</Link><span>/</span><Link href="/academy/courses">课程目录</Link><span>/</span><Link href={'/academy/courses/' + encodeURIComponent(course.slug)}>{course.title}</Link><span>/</span><span>{lesson.title}</span></div>
      <p className="eyebrow">COURSE LESSON</p><h1>{lesson.title}</h1>
      <p className="lead">{course.title}</p>
      <div className="action-row"><Link className="site-button" href={'/academy/courses/' + encodeURIComponent(course.slug)}>返回课程大纲</Link><LessonCompleteButton lessonId={lesson.id} /></div>
    </div></section>
    <section className="section"><div className="wrap lesson-layout">
      <article className="lesson-content">
        {lesson.lessonType === 'video' ? videoUrl && /\.(mp4|webm|ogg)(\?|#|$)/i.test(videoUrl) ? <VideoLessonPlayer lessonId={lesson.id} src={videoUrl} /> : <div className="lesson-media-placeholder"><span className="material-symbols-rounded">play_circle</span><p>视频课程</p>{videoUrl ? <a className="site-button site-button-primary" href={videoUrl} target="_blank" rel="noopener noreferrer">在新窗口打开视频 ↗</a> : <p>视频地址尚未配置。</p>}</div> : null}
        {lesson.lessonType === 'article' ? <div className="article-body"><LexicalRenderer data={lesson.content} /></div> : null}
        {lesson.lessonType === 'external' ? <div className="lesson-media-placeholder"><span className="material-symbols-rounded">open_in_new</span><p>本课时通过外部课程平台学习。</p>{externalUrl ? <a className="site-button site-button-primary" href={externalUrl} target="_blank" rel="noopener noreferrer nofollow">打开外部课程 ↗</a> : <p>外部课程地址尚未配置。</p>}</div> : null}
        <nav className="lesson-sequence-nav" aria-label="课时导航">
          {previousLesson ? <Link className="site-button" href={'/academy/courses/' + encodeURIComponent(course.slug) + '/lessons/' + encodeURIComponent(String(previousLesson.id))}>← 上一课：{previousLesson.title}</Link> : <span />}
          {nextLesson ? <Link className="site-button site-button-primary" href={'/academy/courses/' + encodeURIComponent(course.slug) + '/lessons/' + encodeURIComponent(String(nextLesson.id))}>下一课：{nextLesson.title} →</Link> : <Link className="site-button" href={'/academy/courses/' + encodeURIComponent(course.slug)}>返回课程大纲</Link>}
        </nav>
        <div className="lesson-bottom-action"><LessonCompleteButton lessonId={lesson.id} /></div>
      </article>
      <aside className="lesson-aside"><span className="cyber-label">LEARNING GUIDE</span><h2>学习提示</h2><p>完成本课时后，点击“标记本课时完成”，系统会保存你的学习记录，并更新课程整体进度。</p><div className="callout">学习进度与会员账号绑定，登录后可在“我的工作台”中继续学习。</div></aside>
    </div></section>
  </SiteShell>
}
