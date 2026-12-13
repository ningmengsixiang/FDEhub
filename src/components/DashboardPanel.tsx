'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MemberProfileEditor } from './MemberProfileEditor'
import { MyCoursesPanel } from './MyCoursesPanel'
import { useEffect, useState } from 'react'

type Profile = {
  displayName?: string
  email?: string
  jobTitle?: string
  bio?: string
  focusAreas?: string[]
  createdAt?: string
}

function displayDate(value?: string) {
  return value ? new Date(value).toLocaleDateString('zh-CN') : '—'
}

export function DashboardPanel() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetch('/api/v1/members/me', { credentials: 'same-origin' })
      .then(async (response) => {
        const result = await response.json()
        if (!response.ok) throw new Error(result?.error?.message || '请先登录会员账号。')
        return result.data as Profile
      })
      .then((data) => { if (active) setProfile(data) })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : '无法读取会员资料。')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function logout() {
    await fetch('/api/members/logout', { method: 'POST', credentials: 'same-origin' })
    router.push('/login')
  }

  if (loading) return <div className="workspace-section"><p className="hint">正在读取会员工作台…</p></div>
  if (error || !profile) {
    return (
      <div className="workspace-section">
        <div className="empty-state">
          <span className="empty-state-mark">F</span>
          <h2>需要登录会员账号</h2>
          <p>{error || '请登录后查看你的会员工作台。'}</p>
          <Link className="site-button site-button-primary" href="/login">前往登录</Link>
        </div>
      </div>
    )
  }

  const completedProfile = Boolean(profile.displayName && profile.jobTitle && profile.bio)
  return (
    <div className="workspace-content">
      <div className="workspace-welcome">
        <div className="workspace-avatar">{(profile.displayName || 'F').slice(0, 1).toUpperCase()}</div>
        <div>
          <span className="cyber-label">MEMBER WORKSPACE</span>
          <h2>你好，{profile.displayName || 'FDE 工程师'}</h2>
          <p>{profile.jobTitle || profile.email} · 你的会员工作空间已就绪。</p>
        </div>
        <span className="pill orange">邮箱已验证</span>
      </div>

      <div className="grid four workspace-metrics">
        <article className="metric-card"><span className="material-symbols-rounded">verified_user</span><b>正常</b><small>会员状态</small></article>
        <article className="metric-card"><span className="material-symbols-rounded">interests</span><b>{profile.focusAreas?.length || 0}</b><small>关注方向</small></article>
        <article className="metric-card"><span className="material-symbols-rounded">event</span><b>{displayDate(profile.createdAt)}</b><small>加入日期</small></article>
        <article className="metric-card"><span className="material-symbols-rounded">account_circle</span><b>{completedProfile ? '完整' : '待完善'}</b><small>个人资料</small></article>
      </div>

      <MyCoursesPanel />

      <section className="workspace-section">
        <div className="workspace-section-heading">
          <div><span className="cyber-label">MEMBER PROFILE</span><h2>个人资料</h2><p>维护公开展示的职业方向和专业介绍。</p></div>
          <button className="text-action" type="button" onClick={logout}>退出登录</button>
        </div>
        <MemberProfileEditor profile={profile} onSaved={(updated) => setProfile((current) => current ? { ...current, ...updated } : updated)} />
      </section>

      <div className="workspace-columns">
        <section className="workspace-section">
          <div className="workspace-section-heading"><div><span className="cyber-label">SAVED LIBRARY</span><h2>我的收藏</h2><p>集中查看保存的知识、指南、案例与资源。</p></div></div>
          <div className="empty-state"><h2>收藏功能尚未接入</h2><p>后续模块将接入真实账户收藏，不使用浏览器演示数据。</p><Link className="link" href="/academy">先去探索知识内容 ↗</Link></div>
        </section>
        <section className="workspace-section">
          <div className="workspace-section-heading"><div><span className="cyber-label">RECENT ACTIVITY</span><h2>最近浏览</h2><p>查看最近访问的内容和工程实践。</p></div></div>
          <div className="empty-state"><h2>浏览记录功能尚未接入</h2><p>后续将与会员账户绑定，跨设备同步使用记录。</p><Link className="link" href="/engineering">浏览工程实践 ↗</Link></div>
        </section>
      </div>

      <section className="workspace-section community-mini">
        <div className="workspace-section-heading"><div><span className="cyber-label">COMMUNITY CONTRIBUTIONS</span><h2>我的社区发布</h2><p>查看社区投稿和审核状态。</p></div><Link className="text-action" href="/community/submit">发布新内容 ↗</Link></div>
        <div className="empty-state"><h2>投稿记录列表待接入</h2><p>投稿功能已开放，个人投稿列表会在后续模块中接入。</p></div>
      </section>

      <section className="workspace-section">
        <div className="workspace-section-heading"><div><span className="cyber-label">CONSULTATION REQUESTS</span><h2>我的咨询意向</h2><p>查看企业合作或专业咨询的跟进进度。</p></div><Link className="text-action" href="/consulting">发起新咨询 ↗</Link></div>
        <div className="empty-state"><h2>咨询记录列表待接入</h2><p>当前咨询申请已进入运营后台，会员侧记录列表将在后续阶段开发。</p></div>
      </section>

      <div className="dashboard-actions">
        <Link className="site-button site-button-primary" href="/community">进入社区</Link>
        <Link className="site-button" href="/resources">浏览资源</Link>
      </div>
    </div>
  )
}
