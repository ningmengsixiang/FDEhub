'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MemberProfileEditor } from './MemberProfileEditor'
import { useEffect, useState } from 'react'

type Profile = {
  displayName?: string
  email?: string
  jobTitle?: string
  bio?: string
  focusAreas?: string[]
  createdAt?: string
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
      .then((data) => {
        if (active) setProfile(data)
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : '无法读取会员资料。')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function logout() {
    await fetch('/api/members/logout', { method: 'POST', credentials: 'same-origin' })
    router.push('/login')
  }

  if (loading) return <div className="dashboard-panel">正在读取会员工作台…</div>
  if (error || !profile) {
    return (
      <div className="dashboard-panel">
        <h2>需要登录会员账号</h2>
        <p>{error || '请登录后查看你的会员工作台。'}</p>
        <Link className="site-button site-button-primary" href="/login">前往登录</Link>
      </div>
    )
  }

  return (
    <div className="dashboard-panel">
      <div className="dashboard-profile">
        <span className="dashboard-avatar">{(profile.displayName || 'F').slice(0, 1).toUpperCase()}</span>
        <div>
          <p className="site-eyebrow">MEMBER WORKSPACE</p>
          <h2>{profile.displayName || 'FDEhub Member'}</h2>
          <p>{profile.jobTitle || profile.email}</p>
        </div>
      </div>
      {profile.bio ? <p className="dashboard-bio">{profile.bio}</p> : null}
      <div className="dashboard-stats">
        <div><strong>已连接</strong><span>会员账户</span></div>
        <div><strong>{profile.focusAreas?.length || 0}</strong><span>关注方向</span></div>
        <div><strong>{profile.createdAt ? new Date(profile.createdAt).toLocaleDateString('zh-CN') : '—'}</strong><span>加入日期</span></div>
      </div>
      <MemberProfileEditor profile={profile} onSaved={(updated) => setProfile((current) => current ? { ...current, ...updated } : updated)} />
      <div className="dashboard-actions">
        <Link className="site-button site-button-primary" href="/community">进入社区</Link>
        <Link className="site-button" href="/resources">浏览资源</Link>
        <button className="site-button" type="button" onClick={logout}>退出登录</button>
      </div>
    </div>
  )
}
