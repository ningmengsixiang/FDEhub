'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'

type State = { kind: 'idle' | 'error' | 'success'; message: string }
type PostType = 'practice' | 'discussion' | 'case' | 'resource'
type FormValues = {
  postType: PostType
  title: string
  topic: string
  summary: string
  body: string
}

const emptyValues: FormValues = {
  postType: 'practice',
  title: '',
  topic: '',
  summary: '',
  body: '',
}

function lexicalDocument(text: string) {
  const children = text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => ({
      type: 'paragraph',
      children: [{
        detail: 0,
        format: 0,
        mode: 'normal',
        style: '',
        text: paragraph,
        type: 'text',
        version: 1,
      }],
      direction: null,
      format: '',
      indent: 0,
      version: 1,
    }))

  return {
    root: {
      type: 'root',
      children,
      direction: null,
      format: '',
      indent: 0,
      version: 1,
    },
  }
}

export function CommunityPostForm({ editId }: { editId?: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [loadingEdit, setLoadingEdit] = useState(Boolean(editId))
  const [submitted, setSubmitted] = useState(false)
  const [state, setState] = useState<State>({ kind: 'idle', message: '' })
  const [values, setValues] = useState<FormValues>(emptyValues)
  const [moderationNote, setModerationNote] = useState('')

  useEffect(() => {
    if (!editId) return
    let active = true
    fetch(`/api/v1/me/community-posts/${encodeURIComponent(editId)}`, {
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then(async (response) => {
        const result = await response.json()
        if (!response.ok) throw new Error(result?.error?.message || '无法读取需要修改的投稿。')
        return result.data
      })
      .then((post) => {
        if (!active) return
        setValues({
          postType: post.postType as PostType,
          title: post.title || '',
          topic: post.topic || '',
          summary: post.summary || '',
          body: post.bodyText || '',
        })
        setModerationNote(post.moderationNote || '')
      })
      .catch((reason: unknown) => {
        if (active) setState({
          kind: 'error',
          message: reason instanceof Error ? reason.message : '无法读取需要修改的投稿。',
        })
      })
      .finally(() => { if (active) setLoadingEdit(false) })
    return () => { active = false }
  }, [editId])

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setState({ kind: 'idle', message: '' })

    const payload = {
      ...values,
      body: lexicalDocument(values.body),
    }

    try {
      const response = await fetch(
        editId ? `/api/v1/me/community-posts/${encodeURIComponent(editId)}` : '/api/v1/community/posts',
        {
          method: editId ? 'PATCH' : 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      )
      const result = await response.json()
      if (!response.ok) {
        setState({
          kind: 'error',
          message: result?.error?.message || '投稿失败，请检查填写内容或重新登录。',
        })
        if (response.status === 401) {
          router.push(`/login?next=${encodeURIComponent(editId ? `/community/submit?edit=${editId}` : '/community/submit')}`)
        }
      } else if (editId) {
        setSubmitted(true)
        setState({
          kind: 'success',
          message: '修改已提交，投稿重新进入审核流程。审核通过后会在社区公开展示。',
        })
        router.refresh()
      } else {
        setState({
          kind: 'success',
          message: '投稿已成功提交，当前状态为待审核。审核通过后会在社区公开展示。',
        })
        setValues(emptyValues)
      }
    } catch {
      setState({ kind: 'error', message: '网络暂时不可用，请稍后重试。' })
    } finally {
      setBusy(false)
    }
  }

  if (loadingEdit) return <div className="member-activity-empty">正在加载你的投稿内容…</div>

  return (
    <form className="site-form community-post-form" onSubmit={submit}>
      {moderationNote ? (
        <div className="submission-moderation-note">
          <strong>审核意见</strong>
          <span>{moderationNote}</span>
        </div>
      ) : null}
      <label>内容类型
        <select name="postType" value={values.postType} onChange={(event) => update('postType', event.target.value as PostType)} required disabled={busy || submitted}>
          <option value="practice">工程实践</option>
          <option value="discussion">技术讨论</option>
          <option value="case">案例复盘</option>
          <option value="resource">工具资源</option>
        </select>
      </label>
      <label>标题
        <input name="title" value={values.title} onChange={(event) => update('title', event.target.value)} required minLength={8} maxLength={120} placeholder="用一句话概括这次分享" disabled={busy || submitted} />
      </label>
      <label>主题标签
        <input name="topic" value={values.topic} onChange={(event) => update('topic', event.target.value)} required minLength={2} maxLength={80} placeholder="例如：AI Agent / RAG / 企业集成" disabled={busy || submitted} />
      </label>
      <label>内容摘要
        <textarea name="summary" value={values.summary} onChange={(event) => update('summary', event.target.value)} required minLength={20} maxLength={500} rows={3} placeholder="说明内容解决什么问题、适合哪些人阅读。" disabled={busy || submitted} />
      </label>
      <label>正文
        <textarea name="body" value={values.body} onChange={(event) => update('body', event.target.value)} required minLength={30} maxLength={30000} rows={14} placeholder="介绍背景、技术方案、实施步骤、验证结果与踩坑经验。段落之间空一行。" disabled={busy || submitted} />
      </label>
      <p className="note">投稿会进入审核流程。请勿提交客户机密、个人隐私、未授权案例、密钥或受限资料。</p>
      {!submitted ? (
        <button className="site-button site-button-primary" type="submit" disabled={busy}>
          {busy ? '提交中…' : editId ? '保存修改并重新提交审核' : '提交审核'}
        </button>
      ) : (
        <Link className="site-button site-button-primary" href="/dashboard">返回我的工作台</Link>
      )}
      {state.message ? <p className={`form-status form-status-${state.kind}`} role="status">{state.message}</p> : null}
    </form>
  )
}
