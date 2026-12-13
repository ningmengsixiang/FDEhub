import Link from 'next/link'
import { notFound } from 'next/navigation'
import { LexicalRenderer } from '@/components/LexicalRenderer'
import { LessonCompleteButton } from '@/components/LessonCompleteButton'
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
  const videoUrl = safeHttpUrl(lesson.videoUrl)
  const externalUrl = safeHttpUrl(lesson.externalUrl)

  return <SiteShell>
    <section className="page-hero"><div className="wrap">
      <div className="breadcrumbs"><Link href="/academy">FDE 学院</Link><span>/</span><Link href="/academy/courses">课程目录</Link><span>/</span><Link href={'/academy/courses/' + encodeURIComponent(course.slug)}>{course.title}</Link><span>/</span><span>{lesson.title}</span></div>
      <p className="eyebrow">COURSE LESSON</p><h1>{lesson.title}</h1>
      <p className="lead">{course.title}</p>
      <div className="action-row"><Link className="site-button" href={'/academy/courses/' + encodeURIComponent(course.slug)}>返回课程大纲</Link><LessonCompleteButton lessonId={lesson.id} /></div>
    </div></section>
    <section className="section"><div className="wrap lesson-layout">
      <article className="lesson-content">
        {lesson.lessonType === 'video' ? videoUrl && /\.(mp4|webm|ogg)(\?|#|$)/i.test(videoUrl) ? <video className="lesson-video" controls preload="metadata" src={videoUrl}>当前浏览器不支持视频播放。</video> : <div className="lesson-media-placeholder"><span className="material-symbols-rounded">play_circle</span><p>视频课程</p>{videoUrl ? <a className="site-button site-button-primary" href={videoUrl} target="_blank" rel="noopener noreferrer">在新窗口打开视频 ↗</a> : <p>视频地址尚未配置。</p>}</div> : null}
        {lesson.lessonType === 'article' ? <div className="article-body"><LexicalRenderer data={lesson.content} /></div> : null}
        {lesson.lessonType === 'external' ? <div className="lesson-media-placeholder"><span className="material-symbols-rounded">open_in_new</span><p>本课时通过外部课程平台学习。</p>{externalUrl ? <a className="site-button site-button-primary" href={externalUrl} target="_blank" rel="noopener noreferrer nofollow">打开外部课程 ↗</a> : <p>外部课程地址尚未配置。</p>}</div> : null}
        <div className="lesson-bottom-action"><LessonCompleteButton lessonId={lesson.id} /></div>
      </article>
      <aside className="lesson-aside"><span className="cyber-label">LEARNING GUIDE</span><h2>学习提示</h2><p>完成本课时后，点击“标记本课时完成”，系统会保存你的学习记录，并更新课程整体进度。</p><div className="callout">学习进度与会员账号绑定，登录后可在“我的工作台”中继续学习。</div></aside>
    </div></section>
  </SiteShell>
}
