'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type MemberLibraryItem = {
  id: string | number
  targetType: string
  targetId: string
  title: string
  summary: string
  href: string
  savedAt?: string
  viewedAt?: string
}

type LibraryState = { bookmarks: MemberLibraryItem[]; recentViews: MemberLibraryItem[] }

function formatDate(value?: string) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('zh-CN')
}

export function MemberLibraryPanel() {
  const [data, setData] = useState<LibraryState>({ bookmarks: [], recentViews: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyBookmark, setBusyBookmark] = useState<string | null>(null)
  const [clearingHistory, setClearingHistory] = useState(false)
  const [actionMessage, setActionMessage] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      fetch('/api/v1/me/bookmarks', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/v1/me/recent-views', { credentials: 'same-origin', cache: 'no-store' }),
    ])
      .then(async ([bookmarkResponse, recentResponse]) => {
        const [bookmarkResult, recentResult] = await Promise.all([
          bookmarkResponse.json(),
          recentResponse.json(),
        ])
        if (!bookmarkResponse.ok) throw new Error(bookmarkResult?.error?.message || '无法读取收藏。')
        if (!recentResponse.ok) throw new Error(recentResult?.error?.message || '无法读取最近浏览。')
        return {
          bookmarks: (bookmarkResult?.data?.items || []) as MemberLibraryItem[],
          recentViews: (recentResult?.data?.items || []) as MemberLibraryItem[],
        }
      })
      .then((next) => { if (active) setData(next) })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : '个人内容记录暂时无法加载。')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function removeBookmark(item: MemberLibraryItem) {
    const key = `${item.targetType}:${item.targetId}`
    setBusyBookmark(key)
    setActionMessage('')
    try {
      const response = await fetch('/api/v1/me/bookmarks', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType: item.targetType, targetId: item.targetId }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.message || '取消收藏失败。')
      setData((current) => ({
        ...current,
        bookmarks: current.bookmarks.filter((entry) => entry.targetType !== item.targetType || entry.targetId !== item.targetId),
      }))
    } catch (reason) {
      setActionMessage(reason instanceof Error ? reason.message : '取消收藏失败，请稍后重试。')
    } finally {
      setBusyBookmark(null)
    }
  }

  async function clearRecentViews() {
    setClearingHistory(true)
    setActionMessage('')
    try {
      const response = await fetch('/api/v1/me/recent-views', {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.message || '清空浏览记录失败。')
      setData((current) => ({ ...current, recentViews: [] }))
    } catch (reason) {
      setActionMessage(reason instanceof Error ? reason.message : '清空浏览记录失败，请稍后重试。')
    } finally {
      setClearingHistory(false)
    }
  }

  function renderItems(items: MemberLibraryItem[], emptyTitle: string, emptyDescription: string, icon: string, mode: 'bookmark' | 'recent') {
    if (loading) return <div className="member-activity-empty">正在同步记录…</div>
    if (error) return <div className="member-activity-empty member-activity-error">{error}</div>
    if (!items.length) {
      return (
        <div className="member-activity-empty">
          <span className="material-symbols-rounded">{icon}</span>
          <h3>{emptyTitle}</h3>
          <p>{emptyDescription}</p>
        </div>
      )
    }
    return (
      <div className="member-library-list">
        {items.map((item) => (
          <article className="member-library-item" key={`${item.targetType}:${item.targetId}`}>
            <div className="member-library-icon"><span className="material-symbols-rounded">{item.targetType === 'courses' ? 'school' : item.targetType === 'resources' ? 'inventory_2' : 'article'}</span></div>
            <div className="member-library-copy">
              <h3><Link href={item.href}>{item.title}</Link></h3>
              <p>{item.summary || '查看内容详情。'}</p>
              <small>{formatDate(item.savedAt || item.viewedAt)}</small>
            </div>
            <div className="member-library-actions">
              <Link className="member-library-open" href={item.href}>打开 ↗</Link>
              {mode === 'bookmark' ? (
                <button
                  className="member-library-remove"
                  type="button"
                  disabled={busyBookmark === `${item.targetType}:${item.targetId}`}
                  onClick={() => void removeBookmark(item)}
                  aria-label={`取消收藏：${item.title}`}
                >
                  {busyBookmark === `${item.targetType}:${item.targetId}` ? '处理中…' : '取消收藏'}
                </button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    )
  }

  return (
    <div className="member-library-grid">
      <section className="workspace-section">
        <div className="workspace-section-heading">
          <div><span className="cyber-label">SAVED LIBRARY</span><h2>我的收藏</h2><p>保存的文章、指南、案例、资源、帖子与课程。</p></div>
          <span className="member-library-count">{data.bookmarks.length} 条</span>
        </div>
        {renderItems(data.bookmarks, '还没有收藏内容', '在内容详情页点击收藏，便可在这里快速找到它们。', 'bookmark_border', 'bookmark')}
      </section>
      <section className="workspace-section">
        <div className="workspace-section-heading">
          <div><span className="cyber-label">RECENT ACTIVITY</span><h2>最近浏览</h2><p>最近打开的知识内容与课程，最多保留 30 条。</p></div>
          <div className="member-library-heading-actions">
            <span className="member-library-count">{data.recentViews.length} 条</span>
            <button className="member-library-clear" type="button" disabled={!data.recentViews.length || clearingHistory} onClick={() => void clearRecentViews()}>
              {clearingHistory ? '清空中…' : '清空记录'}
            </button>
          </div>
        </div>
        {renderItems(data.recentViews, '暂无最近浏览记录', '登录后打开内容详情，系统会自动记录最近浏览。', 'history', 'recent')}
      </section>
      {actionMessage ? <p className="member-library-message" role="status">{actionMessage}</p> : null}
    </div>
  )
}
