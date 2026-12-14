'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

type CourseRow = {
  id: string | number
  title: string
  slug: string
  status: string
  lessonCount: number
  enrollmentCount: number
  activeEnrollmentCount: number
  completedEnrollmentCount: number
  completionRate: number
  progressRecordCount: number
}

type Overview = {
  totals: {
    courses: number
    publishedCourses: number
    draftCourses: number
    enrollments: number
    activeEnrollments: number
    completedEnrollments: number
    lessons: number
    progressRecords: number
  }
  courses: CourseRow[]
  generatedAt: string
}

const formatTime = (value: string) => new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
}).format(new Date(value))

export function LearningOpsDashboard({ staffEmail }: { staffEmail: string }) {
  const [overview, setOverview] = useState<Overview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/v1/admin/learning/overview', {
        credentials: 'same-origin',
        cache: 'no-store',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.message || '读取课程运营数据失败。')
      setOverview(result.data as Overview)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '读取课程运营数据失败。')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetch('/api/v1/admin/learning/overview', {
      credentials: 'same-origin',
      cache: 'no-store',
    }).then(async (response) => {
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.message || '读取课程运营数据失败。')
      return result.data as Overview
    }).then((data) => {
      if (active) setOverview(data)
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : '读取课程运营数据失败。')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  const totals = overview?.totals
  const metrics = [
    { label: '课程总数', value: totals?.courses ?? '—', detail: `已发布 ${totals?.publishedCourses ?? 0} 门 · 草稿 ${totals?.draftCourses ?? 0} 门`, icon: 'library_books' },
    { label: '累计报名', value: totals?.enrollments ?? '—', detail: `学习中 ${totals?.activeEnrollments ?? 0} 人次`, icon: 'group_add' },
    { label: '已完成学习', value: totals?.completedEnrollments ?? '—', detail: '已完成课程报名记录', icon: 'task_alt' },
    { label: '课时与进度', value: totals?.lessons ?? '—', detail: `进度记录 ${totals?.progressRecords ?? 0} 条`, icon: 'play_lesson' },
  ]

  return <main className="learning-ops">
    <header className="learning-ops-header">
      <div>
        <p className="eyebrow">FDEHUB · ACADEMY OPERATIONS</p>
        <h1>课程运营中心</h1>
        <p className="learning-ops-lead">统一管理免费课程、内容发布与会员学习数据。</p>
      </div>
      <div className="learning-ops-account">
        <span className="material-symbols-rounded" aria-hidden="true">admin_panel_settings</span>
        <span><strong>管理员</strong><small>{staffEmail}</small></span>
        <Link href="/admin" aria-label="打开 Payload 内容管理后台">内容后台 ↗</Link>
      </div>
    </header>

    <nav className="learning-ops-nav" aria-label="运营模块">
      <a className="active" href="#overview"><span className="material-symbols-rounded">dashboard</span>运营总览</a>
      <Link href="/admin/collections/courses"><span className="material-symbols-rounded">menu_book</span>课程管理</Link>
      <Link href="/admin/collections/course-sections"><span className="material-symbols-rounded">format_list_bulleted</span>章节管理</Link>
      <Link href="/admin/collections/course-lessons"><span className="material-symbols-rounded">play_lesson</span>课时管理</Link>
      <Link href="/admin/collections/course-enrollments"><span className="material-symbols-rounded">groups</span>报名记录</Link>
      <Link href="/admin/collections/lesson-progress"><span className="material-symbols-rounded">monitoring</span>学习进度</Link>
    </nav>

    <section id="overview" className="learning-ops-section">
      <div className="learning-ops-section-heading">
        <div><span className="learning-ops-kicker">OVERVIEW</span><h2>运营数据概览</h2><p>数据来自课程、报名及学习进度记录。</p></div>
        <button type="button" className="learning-ops-refresh" onClick={() => void load()} disabled={loading}>
          <span className="material-symbols-rounded">refresh</span>{loading ? '正在刷新' : '刷新数据'}
        </button>
      </div>

      {error ? <div className="learning-ops-error" role="alert"><span className="material-symbols-rounded">error</span><span>{error}</span><button type="button" onClick={() => void load()}>重试</button></div> : null}

      <div className="learning-ops-metrics" aria-live="polite">
        {metrics.map((metric) => <article className="learning-ops-metric" key={metric.label}>
          <div className="learning-ops-metric-top"><span>{metric.label}</span><span className="material-symbols-rounded">{metric.icon}</span></div>
          <strong>{loading ? '…' : metric.value}</strong>
          <small>{metric.detail}</small>
        </article>)}
      </div>
    </section>

    <section className="learning-ops-section">
      <div className="learning-ops-section-heading">
        <div><span className="learning-ops-kicker">COURSE PERFORMANCE</span><h2>课程表现</h2><p>按课程查看报名规模、学习状态与完成率。</p></div>
        <Link className="learning-ops-primary" href="/admin/collections/courses"><span className="material-symbols-rounded">add</span>新建课程</Link>
      </div>
      <div className="learning-ops-table-wrap">
        <table className="learning-ops-table">
          <thead><tr><th>课程名称</th><th>状态</th><th>课时</th><th>报名</th><th>学习中</th><th>完成率</th><th>操作</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={7} className="learning-ops-empty">正在加载课程数据…</td></tr> :
              overview?.courses.length ? overview.courses.map((course) => <tr key={course.id}>
                <td><strong>{course.title}</strong><small>/{course.slug}</small></td>
                <td><span className={course.status === 'published' ? 'learning-ops-status published' : 'learning-ops-status'}>{course.status === 'published' ? '已发布' : '草稿'}</span></td>
                <td>{course.lessonCount}</td>
                <td>{course.enrollmentCount}</td>
                <td>{course.activeEnrollmentCount}</td>
                <td><div className="learning-ops-rate"><span><i style={{ width: `${course.completionRate}%` }} /></span><b>{course.completionRate}%</b></div></td>
                <td><Link href={`/admin/collections/courses/${course.id}`}>编辑 ↗</Link></td>
              </tr>) : <tr><td colSpan={7} className="learning-ops-empty">暂无课程数据。先创建课程草稿，再依次维护章节和课时。</td></tr>}
          </tbody>
        </table>
      </div>
      {overview?.generatedAt ? <p className="learning-ops-updated">数据更新时间：{formatTime(overview.generatedAt)}</p> : null}
    </section>

    <section className="learning-ops-section learning-ops-workflow">
      <div><span className="learning-ops-kicker">CONTENT WORKFLOW</span><h2>内容发布流程</h2><p>按顺序完成内容建设，系统会在服务端执行发布质量门禁。</p></div>
      <ol>
        <li><span>01</span><div><strong>创建课程草稿</strong><small>维护课程介绍、难度、讲师和封面</small></div><Link href="/admin/collections/courses">进入课程管理 ↗</Link></li>
        <li><span>02</span><div><strong>维护章节目录</strong><small>关联课程，设置章节顺序与说明</small></div><Link href="/admin/collections/course-sections">管理章节 ↗</Link></li>
        <li><span>03</span><div><strong>完善课程课时</strong><small>支持视频、图文和外部课程链接</small></div><Link href="/admin/collections/course-lessons">管理课时 ↗</Link></li>
        <li><span>04</span><div><strong>检查并发布课程</strong><small>先发布章节和课时，最后发布课程</small></div><Link href="/admin/collections/courses">执行发布 ↗</Link></li>
      </ol>
    </section>
    <footer className="learning-ops-footer"><span>FDEhub Academy Operations · V1.0</span><span>所有课程免费 · 不包含支付和订单功能</span></footer>
  </main>
}
