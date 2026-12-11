'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { LexicalRenderer } from './LexicalRenderer'
import { MemberContentActions } from './MemberContentActions'

type LessonType = 'video' | 'article' | 'external'
type Lesson = {
  id: string | number
  sectionId: string | number
  title: string
  summary?: string | null
  lessonType: LessonType
  durationSeconds?: number | null
  isPreview: boolean
  videoAsset?: { url?: string; filename?: string } | number | null
  articleBody?: unknown
  externalUrl?: string | null
}
type Section = { id: string | number; title: string; description?: string | null; sortOrder?: number }
type Course = {
  id: string | number
  title: string
  slug: string
  summary: string
  description?: unknown
  coverImage?: { url?: string } | number | null
  instructorName?: string
  level?: string
  durationMinutes?: number
  isFree: boolean
}
type Progress = {
  positionSeconds: number
  durationSeconds: number
  progressPercent: number
  completedAt?: string | null
  lastViewedAt?: string | null
}
type DetailResponse = { course: Course; enrolled: boolean; sections: Section[]; lessons: Lesson[] }

function mediaURL(media: Lesson['videoAsset']): string | undefined {
  if (media && typeof media === 'object' && typeof media.url === 'string') return media.url
  return undefined
}

function levelName(level?: string): string {
  if (level === 'advanced') return '高级'
  if (level === 'intermediate') return '进阶'
  return '入门'
}

export function CourseLearningClient({ courseId }: { courseId: number }) {
  const [detail, setDetail] = useState<DetailResponse | null>(null)
  const [progress, setProgress] = useState<Record<string, Progress>>({})
  const [progressReady, setProgressReady] = useState(false)
  const [activeLessonId, setActiveLessonId] = useState<string | number | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [requiresLogin, setRequiresLogin] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const savedPositions = useRef<Record<string, number>>({})

  const loadDetail = useCallback(async () => {
    try {
      const response = await fetch(`/api/v1/courses/${courseId}`, { credentials: 'same-origin', cache: 'no-store' })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.message || '无法加载课程。')
      const value = result.data as DetailResponse
      setError('')
      setDetail(value)
      setActiveLessonId((current) => {
        if (current !== null && value.lessons.some((lesson) => String(lesson.id) === String(current) && (value.enrolled || lesson.isPreview))) return current
        return value.lessons.find((lesson) => value.enrolled || lesson.isPreview)?.id ?? null
      })

      if (value.enrolled) {
        setProgressReady(false)
        try {
          const entries = await Promise.all(value.lessons.map(async (lesson) => {
            const response = await fetch(
              `/api/v1/courses/${courseId}/lessons/${lesson.id}/progress`,
              { credentials: 'same-origin', cache: 'no-store' },
            )
            if (!response.ok) return [String(lesson.id), null] as const
            const progressResult = await response.json()
            return [String(lesson.id), progressResult.data as Progress] as const
          }))
          const next: Record<string, Progress> = {}
          for (const [id, itemProgress] of entries) if (itemProgress) next[id] = itemProgress
          setProgress(next)
          savedPositions.current = Object.fromEntries(
            Object.entries(next).map(([id, itemProgress]) => [id, itemProgress.positionSeconds]),
          )
        } catch {
          setMessage('学习进度暂时无法同步，当前仍可继续学习。')
        } finally {
          setProgressReady(true)
        }
      } else {
        setProgress({})
        savedPositions.current = {}
        setProgressReady(true)
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '加载课程时发生错误。')
    } finally {
      setLoading(false)
    }
  }, [courseId])

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Course and progress state update only after awaited API responses.
  useEffect(() => { void loadDetail() }, [loadDetail])

  const activeLesson = detail?.lessons.find((lesson) => String(lesson.id) === String(activeLessonId)) || null
  const completedCount = detail
    ? detail.lessons.filter((lesson) => Boolean(progress[String(lesson.id)]?.completedAt)).length
    : 0
  const progressPercent = detail?.lessons.length
    ? Math.round((completedCount / detail.lessons.length) * 100)
    : 0

  const saveVideoProgress = useCallback(async (lesson: Lesson, positionSeconds: number) => {
    if (!detail?.enrolled || !Number.isFinite(positionSeconds) || positionSeconds < 0) return
    const id = String(lesson.id)
    try {
      const response = await fetch(
        `/api/v1/courses/${courseId}/lessons/${lesson.id}/progress`,
        {
          method: 'PUT',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ positionSeconds }),
        },
      )
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.message || '学习进度保存失败。')
      setProgress((current) => ({ ...current, [id]: result.data as Progress }))
      savedPositions.current[id] = positionSeconds
      setMessage('学习进度已同步。')
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : '学习进度暂时无法同步。')
    }
  }, [courseId, detail?.enrolled])

  const completeNonVideoLesson = useCallback(async (lesson: Lesson) => {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(
        `/api/v1/courses/${courseId}/lessons/${lesson.id}/complete`,
        { method: 'POST', credentials: 'same-origin' },
      )
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.message || '无法标记课时完成。')
      setProgress((current) => ({ ...current, [String(lesson.id)]: result.data as Progress }))
      setMessage(result.data.courseCompleted ? '恭喜你，已完成本课程！' : '本课时已标记完成。')
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : '提交课时完成状态失败。')
    } finally {
      setBusy(false)
    }
  }, [courseId])

  async function enroll() {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(`/api/v1/courses/${courseId}/enroll`, {
        method: 'POST',
        credentials: 'same-origin',
      })
      const result = await response.json()
      if (response.status === 401) {
        setRequiresLogin(true)
        setMessage('请先登录或注册账号，再加入这门免费课程。')
        return
      }
      if (!response.ok) throw new Error(result?.error?.message || '加入课程失败。')
      setRequiresLogin(false)
      setMessage('已成功加入免费课程，正在同步学习内容。')
      await loadDetail()
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : '加入课程失败。')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <section className="section"><div className="wrap"><div className="course-loading">正在载入课程内容…</div></div></section>
  }
  if (error || !detail) {
    return (
      <section className="section"><div className="wrap">
        <div className="empty-state"><h2>课程暂时无法打开</h2><p>{error || '课程可能已下线或不存在。'}</p><Link className="site-button" href="/academy">返回知识中心</Link></div>
      </div></section>
    )
  }

  const course = detail.course
  const videoURL = activeLesson ? mediaURL(activeLesson.videoAsset) : undefined
  const activeProgress = activeLesson ? progress[String(activeLesson.id)] : undefined

  return (
    <div className="course-learning-page">
      <section className="page-hero course-learning-hero">
        <div className="wrap">
          <div className="breadcrumbs"><Link href="/">首页</Link><span>/</span><Link href="/academy">FDE 学院</Link><span>/</span><span>{course.title}</span></div>
          <p className="eyebrow">FDE ACADEMY · 免费课程</p>
          <h1>{course.title}</h1>
          <p className="lead">{course.summary}</p>
          <div className="course-learning-facts">
            <span>{levelName(course.level)}</span>
            <span>{course.durationMinutes ? `约 ${course.durationMinutes} 分钟` : '自主安排学习'}</span>
            <span>{course.instructorName || 'FDEhub 教学团队'}</span>
            <span>免费开放</span>
            <MemberContentActions targetType="courses" targetId={String(course.id)} returnTo={`/academy/courses/${course.id}`} />
          </div>
          {!detail.enrolled ? (
            <div className="course-learning-join">
              <button className="site-button site-button-primary" type="button" onClick={enroll} disabled={busy}>
                {busy ? '处理中…' : '免费加入课程'}
              </button>
              <span>加入后可解锁全部课时，并在多设备间同步学习进度。</span>
              {requiresLogin ? <Link className="site-button" href={`/login?next=${encodeURIComponent(`/academy/courses/${courseId}`)}`}>登录 / 注册</Link> : null}
            </div>
          ) : (
            <div className="course-learning-overview">
              <span className="pill orange">已加入课程</span>
              <span>课时完成 {completedCount}/{detail.lessons.length}</span>
              <div className="course-progress-track"><span style={{ width: `${progressPercent}%` }} /></div>
              <b>{progressPercent}%</b>
            </div>
          )}
          {message ? <p className="form-status course-learning-message" role="status">{message}</p> : null}
        </div>
      </section>

      <section className="section">
        <div className="wrap course-learning-layout">
          <aside className="course-learning-outline">
            <div className="course-outline-heading">
              <div><span className="cyber-label">COURSE CONTENT</span><h2>课程目录</h2></div>
              <span>{detail.lessons.length} 课时</span>
            </div>
            {detail.sections.map((section) => {
              const lessons = detail.lessons.filter((lesson) => String(lesson.sectionId) === String(section.id))
              if (!lessons.length) return null
              return (
                <section className="course-outline-section" key={section.id}>
                  <h3>{section.title}</h3>
                  {lessons.map((lesson) => {
                    const isLocked = !detail.enrolled && !lesson.isPreview
                    const itemProgress = progress[String(lesson.id)]
                    return (
                      <button
                        className={String(activeLessonId) === String(lesson.id) ? 'course-lesson-link active' : 'course-lesson-link'}
                        key={lesson.id}
                        type="button"
                        disabled={isLocked}
                        onClick={() => setActiveLessonId(lesson.id)}
                      >
                        <span className="material-symbols-rounded">
                          {itemProgress?.completedAt ? 'task_alt' : isLocked ? 'lock' : lesson.lessonType === 'video' ? 'play_circle' : lesson.lessonType === 'article' ? 'description' : 'open_in_new'}
                        </span>
                        <span className="course-lesson-title">{lesson.title}</span>
                        {lesson.isPreview && !detail.enrolled ? <small>预览</small> : null}
                        {itemProgress?.completedAt ? <small>完成</small> : null}
                      </button>
                    )
                  })}
                </section>
              )
            })}
          </aside>

          <main className="course-learning-stage">
            {!activeLesson ? (
              <div className="empty-state">
                <h2>课程内容已准备就绪</h2>
                <p>{detail.enrolled ? '请从左侧课程目录选择课时。' : '先免费加入课程，即可开始完整学习。'}</p>
                {!detail.enrolled ? <><button className="site-button site-button-primary" type="button" onClick={enroll} disabled={busy}>免费加入课程</button>{requiresLogin ? <Link className="site-button" href={`/login?next=${encodeURIComponent(`/academy/courses/${courseId}`)}`}>登录 / 注册</Link> : null}</> : null}
              </div>
            ) : (
              <>
                <div className="course-stage-heading">
                  <div><span className="cyber-label">{activeLesson.lessonType.toUpperCase()} LESSON</span><h2>{activeLesson.title}</h2><p>{activeLesson.summary || '按自己的节奏学习，进度会自动同步。'}</p></div>
                  {activeProgress?.completedAt ? <span className="pill orange">已完成</span> : null}
                </div>

                {activeLesson.lessonType === 'video' ? (
                  videoURL ? (
                    <div className="course-video-frame">
                      <video
                        key={String(activeLesson.id)}
                        ref={videoRef}
                        controls
                        playsInline
                        preload="metadata"
                        onLoadedMetadata={(event) => {
                          const saved = activeProgress?.positionSeconds || 0
                          if (saved > 0 && saved < event.currentTarget.duration) event.currentTarget.currentTime = saved
                        }}
                        onTimeUpdate={(event) => {
                          const position = event.currentTarget.currentTime
                          const id = String(activeLesson.id)
                          if (detail.enrolled && position - (savedPositions.current[id] || 0) >= 15) {
                            savedPositions.current[id] = position
                            void saveVideoProgress(activeLesson, position)
                          }
                        }}
                        onError={() => setMessage('视频文件不可用或尚未通过媒体安全审核，请联系课程管理员。')}
                        onPause={(event) => {
                          if (detail.enrolled) void saveVideoProgress(activeLesson, event.currentTarget.currentTime)
                        }}
                      >
                        <source src={videoURL} />
                        当前浏览器不支持视频播放。
                      </video>
                    </div>
                  ) : (
                    <div className="course-content-placeholder"><span className="material-symbols-rounded">video_library</span><p>该视频文件当前不可访问，请检查媒体审核状态或联系课程管理员。</p></div>
                  )
                ) : activeLesson.lessonType === 'article' ? (
                  <div className="course-article-content"><LexicalRenderer data={activeLesson.articleBody} /></div>
                ) : (
                  <div className="course-external-content">
                    <span className="material-symbols-rounded">open_in_new</span>
                    <h3>外部课程内容</h3>
                    <p>此课时由合作平台提供。打开新窗口学习后，返回本页标记完成。</p>
                    {activeLesson.externalUrl ? <a className="site-button site-button-primary" href={activeLesson.externalUrl} target="_blank" rel="noopener noreferrer">打开课程链接 ↗</a> : <p>外部链接暂不可用。</p>}
                  </div>
                )}

                {detail.enrolled && activeLesson.lessonType !== 'video' && !activeProgress?.completedAt ? (
                  <div className="course-complete-action">
                    <button className="site-button site-button-primary" type="button" disabled={busy} onClick={() => completeNonVideoLesson(activeLesson)}>
                      {busy ? '提交中…' : '标记本课时完成'}
                    </button>
                  </div>
                ) : null}
                <div className="course-learning-tip">
                  <span className="material-symbols-rounded">sync</span>
                  <p>{detail.enrolled ? progressReady ? '学习进度已与账号关联，可在其他设备继续学习。' : '正在同步你的学习进度…' : '预览课时可直接查看，加入课程后可保存学习进度并解锁完整内容。'}</p>
                </div>
              </>
            )}
          </main>
        </div>
      </section>
    </div>
  )
}
