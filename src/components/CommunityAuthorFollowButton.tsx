'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type Props = {
  memberId: string
  returnTo: string
  initialDisplayName?: string
  initialJobTitle?: string
}

export function CommunityAuthorFollowButton({
  memberId,
  returnTo,
  initialDisplayName,
  initialJobTitle,
}: Props) {
  const [displayName, setDisplayName] = useState(initialDisplayName || 'FDEhub 会员')
  const [jobTitle, setJobTitle] = useState(initialJobTitle || '')
  const [followerCount, setFollowerCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [following, setFollowing] = useState(false)
  const [isSelf, setIsSelf] = useState(false)
  const [loginRequired, setLoginRequired] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    fetch(`/api/v1/community/members/${encodeURIComponent(memberId)}/follow`, {
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then(async (response) => {
        const result = await response.json()
        if (!response.ok) throw new Error(result?.error?.message || '无法读取作者资料。')
        return result.data
      })
      .then((data) => {
        if (!active) return
        setDisplayName(data.member?.displayName || initialDisplayName || 'FDEhub 会员')
        setJobTitle(data.member?.jobTitle || initialJobTitle || '')
        setFollowerCount(Number(data.followerCount || 0))
        setFollowingCount(Number(data.followingCount || 0))
        setFollowing(Boolean(data.following))
        setIsSelf(Boolean(data.isSelf))
      })
      .catch((reason: unknown) => {
        if (active) setMessage(reason instanceof Error ? reason.message : '无法读取作者资料。')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [memberId, initialDisplayName, initialJobTitle])

  async function toggleFollow() {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(`/api/v1/community/members/${encodeURIComponent(memberId)}/follow`, {
        method: following ? 'DELETE' : 'POST',
        credentials: 'same-origin',
      })
      const result = await response.json()
      if (response.status === 401) {
        setLoginRequired(true)
        return
      }
      if (!response.ok) throw new Error(result?.error?.message || '关注操作失败。')
      setFollowing(Boolean(result?.data?.following))
      setFollowerCount(Number(result?.data?.followerCount || 0))
      setFollowingCount(Number(result?.data?.followingCount || followingCount))
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : '关注操作失败，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="community-author-follow">
      <div className="community-author-avatar">{displayName.slice(0, 1).toUpperCase()}</div>
      <div className="community-author-copy">
        <strong><Link href={`/community/members/${encodeURIComponent(memberId)}`}>{displayName}</Link></strong>
        {jobTitle ? <span>{jobTitle}</span> : null}
        <small>{followerCount} 位粉丝 · 关注 {followingCount} 人</small>
      </div>
      {!isSelf ? (
        <button
          className={following ? 'community-follow-button is-following' : 'community-follow-button'}
          type="button"
          disabled={loading || busy || Boolean(message && !followerCount && !followingCount)}
          onClick={() => void toggleFollow()}
          aria-pressed={following}
        >
          {busy ? '处理中…' : following ? '已关注' : '关注作者'}
        </button>
      ) : <span className="community-author-self">这是你自己</span>}
      {loginRequired ? <Link className="community-author-login" href={`/login?next=${encodeURIComponent(returnTo)}`}>登录后关注</Link> : null}
      {message ? <span className="community-author-message" role="status">{message}</span> : null}
    </div>
  )
}
