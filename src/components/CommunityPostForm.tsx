'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

type State = { kind: 'idle' | 'error' | 'success'; message: string }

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

export function CommunityPostForm() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [state, setState] = useState<State>({ kind: 'idle', message: '' })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setState({ kind: 'idle', message: '' })

    const payload = {
      postType: String(form.get('postType') || 'practice'),
      title: String(form.get('title') || ''),
      topic: String(form.get('topic') || ''),
      summary: String(form.get('summary') || ''),
      body: lexicalDocument(String(form.get('body') || '')),
    }

    try {
      const response = await fetch('/api/v1/community/posts', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json()
      if (!response.ok) {
        setState({
          kind: 'error',
          message: result?.error?.message || '投稿失败，请检查填写内容或重新登录。',
        })
        if (response.status === 401) {
          router.push('/login?next=/community/submit')
        }
      } else {
        setState({
          kind: 'success',
          message: '投稿已成功提交，当前状态为待审核。审核通过后会在社区公开展示。',
        })
        formElement.reset()
      }
    } catch {
      setState({ kind: 'error', message: '网络暂时不可用，请稍后重试。' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="site-form community-post-form" onSubmit={submit}>
      <label>内容类型
        <select name="postType" defaultValue="practice" required>
          <option value="practice">工程实践</option>
          <option value="discussion">技术讨论</option>
          <option value="case">案例复盘</option>
          <option value="resource">工具资源</option>
        </select>
      </label>
      <label>标题
        <input name="title" required minLength={8} maxLength={120} placeholder="用一句话概括这次分享" />
      </label>
      <label>主题标签
        <input name="topic" required minLength={2} maxLength={80} placeholder="例如：AI Agent / RAG / 企业集成" />
      </label>
      <label>内容摘要
        <textarea name="summary" required minLength={20} maxLength={500} rows={3} placeholder="说明内容解决什么问题、适合哪些人阅读。" />
      </label>
      <label>正文
        <textarea name="body" required minLength={30} maxLength={30000} rows={14} placeholder="介绍背景、技术方案、实施步骤、验证结果与踩坑经验。段落之间空一行。" />
      </label>
      <p className="note">投稿会进入审核流程。请勿上传客户机密、个人隐私、未授权案例、密钥或受限资料。</p>
      <button className="site-button site-button-primary" type="submit" disabled={busy}>
        {busy ? '提交中…' : '提交审核'}
      </button>
      {state.message ? (
        <p className={`form-status form-status-${state.kind}`} role="status">{state.message}</p>
      ) : null}
    </form>
  )
}
