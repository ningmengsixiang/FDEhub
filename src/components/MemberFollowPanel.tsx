'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type FollowMember = {
  id: string | number
  displayName: string
  jobTitle?: string | null
  bio?: string | null
  followedAt?: string
}

type FollowData = {
  following: FollowMember[]
  followers: FollowMember[]
}

export function MemberFollowPanel() {
  const [data, setData] = useState<FollowData>({ following: [], followers: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'following' | 'followers'>('following')

  useEffect(() => {
    let active = true
    Promise.all([
      fetch('/api/v1/me/follows?type=following&limit=100', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/v1/me/follows?type=followers&limit=100', { credentials: 'same-origin', cache: 'no-store' }),
    ])
      .then(async ([followingResponse, followersResponse]) => {
        const [followingResult, followersResult] = await Promise.all([
          followingResponse.json(),
          followersResponse.json(),
        ])
        if (!followingResponse.ok) throw new Error(followingResult?.error?.message || '无法读取关注名单。')
        if (!followersResponse.ok) throw new Error(followersResult?.error?.message || '无法读取粉丝名单。')
        return {
          following: (followingResult?.data?.items || []) as FollowMember[],
          followers: (followersResult?.data?.items || []) as FollowMember[],
        }
      })
      .then((next) => { if (active) setData(next) })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : '关注记录暂时无法加载。')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const items = activeTab === 'following' ? data.following : data.followers

  return (
    <section className="workspace-section member-follow-panel">
      <div className="workspace-section-heading">
        <div><span className="cyber-label">NETWORK</span><h2>我的关注与粉丝</h2><p>管理你的 FDEhub 专业连接。</p></div>
        <div className="member-follow-tabs" role="tablist" aria-label="关注列表类型">
          <button className={activeTab === 'following' ? 'is-active' : ''} type="button" role="tab" aria-selected={activeTab === 'following'} onClick={() => setActiveTab('following')}>关注 {data.following.length}</button>
          <button className={activeTab === 'followers' ? 'is-active' : ''} type="button" role="tab" aria-selected={activeTab === 'followers'} onClick={() => setActiveTab('followers')}>粉丝 {data.followers.length}</button>
        </div>
      </div>
      {loading ? <div className="member-activity-empty">正在读取关注关系…</div> : null}
      {!loading && error ? <div className="member-activity-empty member-activity-error">{error}</div> : null}
      {!loading && !error && items.length === 0 ? (
        <div className="member-activity-empty">
          <span className="material-symbols-rounded">{activeTab === 'following' ? 'person_add' : 'groups'}</span>
          <h3>{activeTab === 'following' ? '还没有关注任何会员' : '暂时还没有粉丝'}</h3>
          <p>{activeTab === 'following' ? '在社区帖子详情页关注优秀的 FDE 工程师，建立专业连接。' : '持续分享工程实践，让更多同行发现你的经验。'}</p>
          <Link className="site-button" href="/community">探索社区</Link>
        </div>
      ) : null}
      {!loading && !error && items.length > 0 ? (
        <div className="member-follow-list">
          {items.map((member) => (
            <article className="member-follow-card" key={member.id}>
              <div className="member-follow-avatar">{(member.displayName || 'F').slice(0, 1).toUpperCase()}</div>
              <div className="member-follow-copy">
                <strong><Link href={`/community/members/${encodeURIComponent(String(member.id))}`}>{member.displayName}</Link></strong>
                {member.jobTitle ? <span>{member.jobTitle}</span> : null}
                {member.bio ? <p>{member.bio}</p> : null}
              </div>
              <span className="member-follow-state">{activeTab === 'following' ? '已关注' : '关注了你'}</span>
            </article>
          ))}
        </div>
      ) : null}
      <p className="member-follow-note">关注名单仅在登录后的个人工作台显示；个人邮箱和账号信息不会公开。</p>
    </section>
  )
}
