'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { MemberContentType } from '@/server/member-content-types'

type Props = {
  targetType: MemberContentType
  targetId: string
  returnTo: string
}

export function MemberContentActions({ targetType, targetId, returnTo }: Props) {
  const [loaded, setLoaded] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    const query = new URLSearchParams({ targetType, targetId })

    fetch(`/api/v1/me/bookmarks?${query.toString()}`, {
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then(async (response) => {
        if (response.status === 401) {
          if (active) {
            setNeedsLogin(true)
            setLoaded(true)
          }
          return
        }
        const result = await response.json()
        if (!response.ok) throw new Error(result?.error?.message || '无法读取收藏状态。')
        if (active) {
          setBookmarked(Boolean(result?.data?.bookmarked))
          setLoaded(true)
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setMessage(reason instanceof Error ? reason.message : '暂时无法读取收藏状态。')
          setLoaded(true)
        }
      })

    // Visit history is independent from the bookmark-state lookup.
    void fetch('/api/v1/me/recent-views', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetType, targetId }),
    }).catch(() => undefined)

    return () => { active = false }
  }, [targetType, targetId])

  async function toggleBookmark() {
    if (needsLogin) return
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/v1/me/bookmarks', {
        method: bookmarked ? 'DELETE' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType, targetId }),
      })
      const result = await response.json()
      if (response.status === 401) {
        setNeedsLogin(true)
        return
      }
      if (!response.ok) throw new Error(result?.error?.message || '收藏操作失败。')
      setBookmarked(!bookmarked)
      setMessage(bookmarked ? '已取消收藏。' : '已保存到我的收藏。')
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : '收藏操作失败，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="member-content-actions">
      <button
        className={bookmarked ? 'outline-action is-bookmarked' : 'outline-action'}
        type="button"
        disabled={!loaded || busy || needsLogin}
        onClick={toggleBookmark}
        aria-pressed={bookmarked}
      >
        <span className="material-symbols-rounded" aria-hidden="true">{bookmarked ? 'bookmark_added' : 'bookmark_add'}</span>
        {busy ? '保存中…' : bookmarked ? '已收藏' : '收藏'}
      </button>
      {needsLogin ? <Link className="member-content-login" href={`/login?next=${encodeURIComponent(returnTo)}`}>登录后收藏</Link> : null}
      {message ? <span className="member-content-action-message" role="status">{message}</span> : null}
    </div>
  )
}
