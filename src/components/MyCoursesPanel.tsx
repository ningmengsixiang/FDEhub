'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type CourseItem = {
  enrollmentId: string | number
  status: string
  progressPercent: number
  completedLessons: number
  totalLessons: number
  lastViewedAt?: string | null
  lastViewedLessonId?: string | number | null
  lastViewedLessonTitle?: string | null
  lastPositionSeconds?: number
  course: { id: string | number; title: string; slug: string; summary?: string; level?: string; instructorName?: string; durationMinutes?: number }
}

export function MyCoursesPanel() {
  const [items, setItems] = useState<CourseItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetch('/api/v1/me/courses', { credentials: 'same-origin' })
      .then(async (response) => {
        const result = await response.json()
        if (!response.ok) throw new Error(result?.error?.message || '无法读取课程记录。')
        return (result?.data?.items || []) as CourseItem[]
      })
      .then((data) => { if (active) setItems(data) })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : '课程记录读取失败。') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const formatPosition = (value?: number) => {
    const seconds = Math.max(0, Math.floor(Number(value) || 0))
    return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
  }

  const formatViewedAt = (value?: string | null) => {
    if (!value) return '尚未开始学习'
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? '最近学习过' : '最近学习：' + new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date)
  }

  return <section className="workspace-section my-courses-panel">
    <div className="workspace-section-heading">
      <div><span className="cyber-label">MY LEARNING</span><h2>我的课程</h2><p>查看已加入课程的学习进度，随时继续学习。</p></div>
      <Link className="text-action" href="/academy/courses">发现更多课程 ↗</Link>
    </div>
    {loading ? <p className="hint">正在加载课程记录…</p> : error ? <div className="empty-state"><p>{error}</p></div> : items.length ? <div className="my-courses-list">
      {items.map((item) => <article className="my-course-item" key={item.enrollmentId}>
        <div className="my-course-icon"><span className="material-symbols-rounded">school</span></div>
        <div className="my-course-main">
          <div className="my-course-heading"><h3>{item.course.title}</h3><span className={item.status === 'completed' ? 'pill green' : 'pill orange'}>{item.status === 'completed' ? '已完成' : '学习中'}</span></div>
          <p>{item.course.summary || 'FDEhub 免费学习课程'}</p>
          <div className="course-progress-track" role="progressbar" aria-label={item.course.title + '学习进度'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.progressPercent}><span style={{ width: item.progressPercent + '%' }} /></div>
          <small>{item.completedLessons}/{item.totalLessons} 个课时 · {item.progressPercent}% · {formatViewedAt(item.lastViewedAt)}</small>
          {item.lastViewedLessonTitle ? <small>上次学习到：{item.lastViewedLessonTitle}{(item.lastPositionSeconds || 0) > 0 ? ' · 视频进度 ' + formatPosition(item.lastPositionSeconds) : ''}</small> : null}
        </div>
        <Link className="site-button" href={item.lastViewedLessonId ? '/academy/courses/' + encodeURIComponent(item.course.slug) + '/lessons/' + encodeURIComponent(String(item.lastViewedLessonId)) : '/academy/courses/' + encodeURIComponent(item.course.slug)}>{item.status === 'completed' ? '复习课程' : '继续学习'}</Link>
      </article>)}
    </div> : <div className="empty-state"><h3>还没有加入课程</h3><p>加入免费课程，系统会自动记录你的学习进度。</p><Link className="site-button site-button-primary" href="/academy/courses">浏览免费课程</Link></div>}
  </section>
}
