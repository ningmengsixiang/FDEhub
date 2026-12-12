'use client'

import Link from 'next/link'
import { useEffect, useState, type FormEvent } from 'react'

type CommunityComment = {
  id: string | number
  body: string
  createdAt: string
  status?: 'pending' | 'approved' | 'rejected' | 'hidden'
  member: { id?: string | number; displayName?: string; jobTitle?: string }
}

const reportReasons = [
  ['spam', '垃圾广告'],
  ['harassment', '骚扰或仇恨内容'],
  ['privacy', '隐私或敏感信息'],
  ['copyright', '版权或未经授权内容'],
  ['misinformation', '不实或误导信息'],
  ['other', '其他违规内容'],
] as const

function formatTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('zh-CN')
}

export function CommunityEngagementPanel({ postId, returnTo }: { postId: string; returnTo: string }) {
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [comments, setComments] = useState<CommunityComment[]>([])
  const [commentText, setCommentText] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [loginRequired, setLoginRequired] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState<(typeof reportReasons)[number][0]>('spam')
  const [reportDescription, setReportDescription] = useState('')
  const [reportBusy, setReportBusy] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      fetch(`/api/v1/community/posts/${encodeURIComponent(postId)}/like`, { credentials: 'same-origin', cache: 'no-store' }),
      fetch(`/api/v1/community/posts/${encodeURIComponent(postId)}/comments?limit=50`, { credentials: 'same-origin', cache: 'no-store' }),
    ])
      .then(async ([likeResponse, commentResponse]) => {
        const [likeResult, commentResult] = await Promise.all([likeResponse.json(), commentResponse.json()])
        if (!likeResponse.ok) throw new Error(likeResult?.error?.message || '无法读取点赞信息。')
        if (!commentResponse.ok) throw new Error(commentResult?.error?.message || '无法读取评论。')
        return {
          liked: Boolean(likeResult?.data?.liked),
          likeCount: Number(likeResult?.data?.likeCount || 0),
          comments: (commentResult?.data?.items || []) as CommunityComment[],
        }
      })
      .then((data) => {
        if (!active) return
        setLiked(data.liked)
        setLikeCount(data.likeCount)
        setComments(data.comments)
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : '社区互动暂时不可用。')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [postId])

  async function toggleLike() {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(`/api/v1/community/posts/${encodeURIComponent(postId)}/like`, {
        method: liked ? 'DELETE' : 'POST',
        credentials: 'same-origin',
      })
      const result = await response.json()
      if (response.status === 401) {
        setLoginRequired(true)
        return
      }
      if (!response.ok) throw new Error(result?.error?.message || '点赞操作失败。')
      setLiked(Boolean(result?.data?.liked))
      setLikeCount(Number(result?.data?.likeCount || 0))
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : '点赞操作失败，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(`/api/v1/community/posts/${encodeURIComponent(postId)}/comments`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: commentText }),
      })
      const result = await response.json()
      if (response.status === 401) {
        setLoginRequired(true)
        return
      }
      if (!response.ok) throw new Error(result?.error?.message || '评论提交失败。')
      const created: CommunityComment = {
        id: result.data.id,
        body: commentText.trim(),
        createdAt: result.data.createdAt || new Date().toISOString(),
        status: 'pending',
        member: { displayName: '我' },
      }
      setComments((current) => [created, ...current])
      setCommentText('')
      setMessage('评论已提交，审核通过后会公开展示。')
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : '评论提交失败，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  async function removePendingComment(comment: CommunityComment) {
    try {
      const response = await fetch(`/api/v1/community/comments/${encodeURIComponent(String(comment.id))}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.message || '无法删除这条评论。')
      setComments((current) => current.filter((item) => item.id !== comment.id))
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : '无法删除这条评论。')
    }
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setReportBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/v1/community/reports', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: 'post',
          targetId: postId,
          reason: reportReason,
          description: reportDescription,
        }),
      })
      const result = await response.json()
      if (response.status === 401) {
        setLoginRequired(true)
        return
      }
      if (!response.ok) throw new Error(result?.error?.message || '举报提交失败。')
      setReportOpen(false)
      setReportDescription('')
      setMessage(result?.data?.alreadySubmitted ? '你已经举报过这条内容。' : '举报已提交，运营团队会进行核查。')
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : '举报提交失败，请稍后重试。')
    } finally {
      setReportBusy(false)
    }
  }

  return (
    <section className="community-engagement">
      <div className="community-engagement-toolbar">
        <div className="community-engagement-actions">
          <button className={liked ? 'community-like-button is-liked' : 'community-like-button'} type="button" disabled={loading || busy} onClick={() => void toggleLike()} aria-pressed={liked}>
            <span className="material-symbols-rounded">{liked ? 'favorite' : 'favorite_border'}</span>
            <strong>{likeCount}</strong>
            <span>{liked ? '已点赞' : '点赞'}</span>
          </button>
          <span className="community-comment-count"><span className="material-symbols-rounded">chat_bubble_outline</span>{comments.filter((comment) => comment.status === 'approved' || !comment.status).length} 条公开评论</span>
        </div>
        <button className="community-report-toggle" type="button" onClick={() => setReportOpen((current) => !current)}>举报内容</button>
      </div>

      {reportOpen ? (
        <form className="community-report-form" onSubmit={submitReport}>
          <strong>举报这条内容</strong>
          <label>举报原因
            <select value={reportReason} onChange={(event) => setReportReason(event.target.value as typeof reportReason)}>
              {reportReasons.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>补充说明（选填）
            <textarea rows={2} maxLength={1000} value={reportDescription} onChange={(event) => setReportDescription(event.target.value)} />
          </label>
          <div className="community-report-actions">
            <button className="outline-action" type="button" onClick={() => setReportOpen(false)}>取消</button>
            <button className="site-button site-button-primary" type="submit" disabled={reportBusy}>{reportBusy ? '提交中…' : '提交举报'}</button>
          </div>
        </form>
      ) : null}

      <div className="community-comments">
        <div className="community-comments-heading">
          <div><span className="cyber-label">COMMUNITY DISCUSSION</span><h2>评论与交流</h2></div>
          <span>{comments.length} 条记录</span>
        </div>

        <form className="community-comment-form" onSubmit={submitComment}>
          <textarea rows={3} minLength={2} maxLength={2000} required value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder="说说你的看法、补充实践经验，或提出一个值得讨论的问题。" />
          <div className="community-comment-form-bottom">
            <small>评论经审核后公开展示，请勿发布客户机密或个人敏感信息。</small>
            <button className="site-button site-button-primary" type="submit" disabled={busy || commentText.trim().length < 2}>{busy ? '提交中…' : '发表评论'}</button>
          </div>
        </form>

        {loading ? <div className="member-activity-empty">正在加载评论…</div> : null}
        {!loading && error ? <div className="member-activity-empty member-activity-error">{error}</div> : null}
        {!loading && !error && comments.length === 0 ? <div className="community-comments-empty">还没有评论，欢迎分享第一个观点。</div> : null}
        {!loading && !error && comments.length > 0 ? (
          <div className="community-comment-list">
            {comments.map((comment) => (
              <article className="community-comment" key={comment.id}>
                <div className="community-comment-avatar">{(comment.member.displayName || 'F').slice(0, 1).toUpperCase()}</div>
                <div className="community-comment-main">
                  <div className="community-comment-meta">
                    <strong>{comment.member.displayName || 'FDEhub 会员'}</strong>
                    {comment.status === 'pending' ? <span className="comment-status-pending">待审核</span> : null}
                    <time>{formatTime(comment.createdAt)}</time>
                  </div>
                  <p>{comment.body}</p>
                  {comment.status === 'pending' ? <button className="comment-remove" type="button" onClick={() => void removePendingComment(comment)}>撤回待审评论</button> : null}
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </div>

      {loginRequired ? <p className="community-login-hint"><Link href={`/login?next=${encodeURIComponent(returnTo)}`}>登录会员账号</Link>后即可点赞、评论或举报。</p> : null}
      {message ? <p className="member-library-message" role="status">{message}</p> : null}
    </section>
  )
}
