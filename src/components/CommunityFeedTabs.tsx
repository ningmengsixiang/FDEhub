'use client'

import Link from 'next/link'
import { useState } from 'react'

type FeedItem = {
  id: string | number
  slug?: string
  title: string
  summary?: string
  topic?: string
  publishedAt?: string
  authorId?: string | number
  authorName?: string
  authorJobTitle?: string
}

type Props = { initialItems: FeedItem[] }

export function CommunityFeedTabs({ initialItems }: Props) {
  const [activeFeed, setActiveFeed] = useState<'recommended' | 'following'>('recommended')
  const [items, setItems] = useState<FeedItem[]>(initialItems)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loginRequired, setLoginRequired] = useState(false)

  async function showFollowing() {
    setActiveFeed('following')
    setError('')
    setLoginRequired(false)
    setLoading(true)
    try {
      const response = await fetch('/api/v1/community/posts?feed=following&page=1&pageSize=30', {
        credentials: 'same-origin',
        cache: 'no-store',
      })
      const result = await response.json()
      if (response.status === 401) {
        setLoginRequired(true)
        setItems([])
        return
      }
      if (!response.ok) throw new Error(result?.error?.message || '无法加载关注动态。')

      const posts = (result?.data?.items || []) as Array<Record<string, unknown>>
      const nextItems: FeedItem[] = posts.map((post) => {
        const author = post.author && typeof post.author === 'object'
          ? post.author as Record<string, unknown>
          : null
        const authorIdValue = author?.id
        const authorId = typeof authorIdValue === 'number' || typeof authorIdValue === 'string'
          ? authorIdValue
          : typeof post.author === 'number' || typeof post.author === 'string'
            ? post.author
            : undefined
        return {
          id: post.id as string | number,
          slug: typeof post.slug === 'string' ? post.slug : undefined,
          title: typeof post.title === 'string' ? post.title : '未命名内容',
          summary: typeof post.summary === 'string' ? post.summary : '',
          topic: typeof post.topic === 'string' ? post.topic : '',
          publishedAt: typeof post.publishedAt === 'string' ? post.publishedAt : undefined,
          ...(authorId !== undefined ? { authorId } : {}),
          authorName: typeof author?.displayName === 'string' ? author.displayName : undefined,
          authorJobTitle: typeof author?.jobTitle === 'string' ? author.jobTitle : undefined,
        }
      })
      setItems(nextItems)
    } catch (reason) {
      setItems([])
      setError(reason instanceof Error ? reason.message : '关注动态暂时无法加载。')
    } finally {
      setLoading(false)
    }
  }

  function showRecommended() {
    setActiveFeed('recommended')
    setItems(initialItems)
    setError('')
    setLoginRequired(false)
  }

  return (
    <div className="community-feed-switcher">
      <div className="community-feed-tabs" role="tablist" aria-label="社区动态类型">
        <button
          className={activeFeed === 'recommended' ? 'is-active' : ''}
          type="button"
          role="tab"
          aria-selected={activeFeed === 'recommended'}
          onClick={showRecommended}
        >推荐</button>
        <button
          className={activeFeed === 'following' ? 'is-active' : ''}
          type="button"
          role="tab"
          aria-selected={activeFeed === 'following'}
          onClick={() => void showFollowing()}
        >关注</button>
      </div>

      {loading ? <div className="member-activity-empty">正在加载你关注的作者动态…</div> : null}
      {!loading && loginRequired ? (
        <div className="empty-state community-feed-empty">
          <h3>登录后查看关注动态</h3>
          <p>登录 FDEhub 后，关注你感兴趣的工程师，就能在这里看到他们最新公开发布的实践。</p>
          <Link className="site-button site-button-primary" href={`/login?next=${encodeURIComponent('/community')}`}>登录查看关注动态</Link>
        </div>
      ) : null}
      {!loading && error ? <div className="member-activity-empty member-activity-error">{error}</div> : null}
      {!loading && !loginRequired && !error && items.length === 0 ? (
        <div className="empty-state community-feed-empty">
          <h3>{activeFeed === 'following' ? '关注的作者还没有公开新内容' : '社区正在积累第一批公开内容'}</h3>
          <p>{activeFeed === 'following' ? '去社区浏览帖子，关注优秀的 FDE 工程师，新的公开实践会出现在这里。' : '欢迎注册会员并分享你的工程经验。'}</p>
          <Link className="site-button" href={activeFeed === 'following' ? '/community' : '/community/submit'}>
            {activeFeed === 'following' ? '探索社区作者' : '发布第一条经验'}
          </Link>
        </div>
      ) : null}
      {!loading && !loginRequired && !error && items.length > 0 ? (
        <div className="community-feed">
          {items.map((item) => (
            <article className="community-post-card" key={item.id}>
              <div className="community-post-meta">
                <span className="pill orange">{item.topic || 'COMMUNITY'}</span>
                <time>{item.publishedAt ? new Date(item.publishedAt).toLocaleDateString('zh-CN') : ''}</time>
              </div>
              <h3><Link href={`/community/${encodeURIComponent(item.slug || String(item.id))}`}>{item.title}</Link></h3>
              <p>{item.summary || ''}</p>
              {item.authorId && /^[1-9]\d{0,9}$/.test(String(item.authorId)) ? (
                <Link className="community-post-author-link" href={`/community/members/${encodeURIComponent(String(item.authorId))}`}>
                  作者：{item.authorName || item.authorJobTitle || '查看会员主页'} ↗
                </Link>
              ) : null}
              <Link className="detail-link link" href={`/community/${encodeURIComponent(item.slug || String(item.id))}`}>阅读内容 ↗</Link>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  )
}
