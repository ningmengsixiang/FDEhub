'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type CourseItem = {
  enrollmentId: string | number
  status: string
  enrolledAt: string
  completedAt?: string | null
  lastViewedAt?: string | null
  course: {
    id: string | number
    title: string
    slug: string
    summary: string
    instructorName: string
    level: string
    durationMinutes: number
    coverImageUrl?: string
  }
  totalLessons: number
  completedLessons: number
  progressPercent: number
}

type SubmissionItem = {
  id: string | number
  slug: string
  postType: string
  title: string
  topic: string
  summary: string
  status: 'draft' | 'in_review' | 'revision_requested' | 'published' | 'rejected'
  moderationNote?: string | null
  publishedAt?: string | null
  createdAt: string
}

type ActivityData = { courses: CourseItem[]; posts: SubmissionItem[] }

const statusLabels: Record<SubmissionItem['status'], string> = {
  draft: '草稿',
  in_review: '审核中',
  revision_requested: '需要修改',
  published: '已发布',
  rejected: '未通过',
}

const levelLabels: Record<string, string> = {
  beginner: '入门',
  intermediate: '进阶',
  advanced: '高级',
}

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('zh-CN')
}

export function MemberActivityPanel() {
  const [data, setData] = useState<ActivityData>({ courses: [], posts: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    Promise.all([
      fetch('/api/v1/me/courses', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/v1/me/community-posts?limit=30', { credentials: 'same-origin', cache: 'no-store' }),
    ])
      .then(async ([courseResponse, postResponse]) => {
        const [courseResult, postResult] = await Promise.all([
          courseResponse.json(),
          postResponse.json(),
        ])
        if (!courseResponse.ok) throw new Error(courseResult?.error?.message || '无法读取学习记录。')
        if (!postResponse.ok) throw new Error(postResult?.error?.message || '无法读取社区投稿。')
        return {
          courses: (courseResult?.data?.items || []) as CourseItem[],
          posts: (postResult?.data?.items || []) as SubmissionItem[],
        }
      })
      .then((next) => { if (active) setData(next) })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : '个人记录暂时无法加载。')
      })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [])

  return (
    <div className="member-activity">
      <section className="workspace-section">
        <div className="workspace-section-heading">
          <div>
            <span className="cyber-label">MY LEARNING</span>
            <h2>我的学习</h2>
            <p>课程报名、课时完成度与最近学习时间。</p>
          </div>
          <Link className="text-action" href="/academy">发现更多课程 ↗</Link>
        </div>

        {loading ? <div className="member-activity-empty">正在同步你的学习记录…</div> : null}
        {!loading && error ? <div className="member-activity-empty member-activity-error">{error}</div> : null}
        {!loading && !error && data.courses.length === 0 ? (
          <div className="member-activity-empty">
            <span className="material-symbols-rounded">school</span>
            <h3>还没有加入课程</h3>
            <p>FDEhub V1.0 的所有课程均免费，加入后即可保存学习进度。</p>
            <Link className="site-button site-button-primary" href="/academy">浏览免费课程</Link>
          </div>
        ) : null}

        {!loading && !error && data.courses.length > 0 ? (
          <div className="member-course-list">
            {data.courses.map((item) => (
              <article className="member-course-card" key={item.enrollmentId}>
                <div className="member-course-visual" style={item.course.coverImageUrl ? { backgroundImage: `linear-gradient(180deg,rgba(8,9,11,.08),rgba(8,9,11,.55)),url("${item.course.coverImageUrl}")` } : undefined}>
                  <span className="material-symbols-rounded">school</span>
                  <span className={item.status === 'completed' ? 'member-course-state complete' : 'member-course-state'}>
                    {item.status === 'completed' ? '已完成' : '学习中'}
                  </span>
                </div>
                <div className="member-course-copy">
                  <div className="member-course-topline">
                    <span>{levelLabels[item.course.level] || '课程'}</span>
                    <span>加入于 {formatDate(item.enrolledAt)}</span>
                  </div>
                  <h3><Link href={`/academy/courses/${item.course.id}`}>{item.course.title}</Link></h3>
                  <p>{item.course.summary}</p>
                  <div className="member-course-progress">
                    <div className="member-course-progress-track" role="progressbar" aria-label={`${item.course.title} 学习完成度`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.progressPercent}>
                      <span style={{ width: `${item.progressPercent}%` }} />
                    </div>
                    <strong>{item.progressPercent}%</strong>
                    <small>{item.completedLessons}/{item.totalLessons} 课时</small>
                  </div>
                  <div className="member-course-bottomline">
                    <span>最近学习：{formatDate(item.lastViewedAt)}</span>
                    <Link className="link" href={`/academy/courses/${item.course.id}`}>{item.status === 'completed' ? '复习课程' : '继续学习'} ↗</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>

      <section className="workspace-section community-mini">
        <div className="workspace-section-heading">
          <div>
            <span className="cyber-label">MY CONTRIBUTIONS</span>
            <h2>我的社区发布</h2>
            <p>查看投稿审核状态与运营反馈。</p>
          </div>
          <Link className="text-action" href="/community/submit">发布新内容 ↗</Link>
        </div>

        {loading ? <div className="member-activity-empty">正在同步你的投稿记录…</div> : null}
        {!loading && !error && data.posts.length === 0 ? (
          <div className="member-activity-empty">
            <span className="material-symbols-rounded">forum</span>
            <h3>还没有社区投稿</h3>
            <p>分享工程实践、技术讨论、案例复盘或工具资源。</p>
            <Link className="site-button site-button-primary" href="/community/submit">发布第一篇内容</Link>
          </div>
        ) : null}
        {!loading && !error && data.posts.length > 0 ? (
          <div className="member-submission-list">
            {data.posts.map((post) => (
              <article className="member-submission-card" key={post.id}>
                <div className="member-submission-main">
                  <div className="member-submission-meta">
                    <span className={`submission-status submission-status-${post.status}`}>{statusLabels[post.status]}</span>
                    <span>{post.topic}</span>
                    <time>{formatDate(post.createdAt)}</time>
                  </div>
                  <h3>{post.status === 'published'
                    ? <Link href={`/community/${encodeURIComponent(post.slug || String(post.id))}`}>{post.title}</Link>
                    : post.title}</h3>
                  <p>{post.summary}</p>
                  {post.moderationNote ? (
                    <div className="submission-moderation-note">
                      <strong>审核意见</strong>
                      <span>{post.moderationNote}</span>
                    </div>
                  ) : null}
                </div>
                {post.status === 'published' ? <Link className="text-action" href={`/community/${encodeURIComponent(post.slug || String(post.id))}`}>查看内容 ↗</Link> : null}
                {post.status === 'revision_requested' || post.status === 'draft'
                  ? <Link className="text-action" href={`/community/submit?edit=${encodeURIComponent(String(post.id))}`}>{post.status === 'draft' ? '继续编辑' : '修改并重新提交'} ↗</Link>
                  : null}
              </article>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  )
}
