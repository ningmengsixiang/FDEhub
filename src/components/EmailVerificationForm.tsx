'use client'

import Link from 'next/link'
import { useEffect, useState, type FormEvent } from 'react'

type Props = { initialToken?: string }

export function EmailVerificationForm({ initialToken = '' }: Props) {
  const [token, setToken] = useState(initialToken)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)

  useEffect(() => {
    if (initialToken && window.location.search) {
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
  }, [initialToken])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setError(false)
    try {
      const response = await fetch('/api/v1/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ token: token.trim() }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(true)
        setMessage(result?.error?.message || '验证链接无效或已过期，请重新申请。')
      } else {
        setMessage('邮箱验证成功！现在可以使用邮箱和密码登录 FDEhub。')
        setToken('')
      }
    } catch {
      setError(true)
      setMessage('网络暂时不可用，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section className="page-hero"><div className="wrap">
        <div className="breadcrumbs"><Link href="/">首页</Link><span>/</span><Link href="/register">会员注册</Link><span>/</span><span>邮箱验证</span></div>
        <p className="eyebrow">MEMBER VERIFICATION</p>
        <h1>验证你的邮箱，<br />激活 FDEhub 会员账号。</h1>
        <p className="lead">打开注册邮件中的验证链接，或将邮件中的一次性验证令牌粘贴到下方。</p>
      </div></section>
      <section className="section"><div className="wrap form-layout">
        <div>
          <p className="eyebrow">ACCOUNT SECURITY</p>
          <h2>确认邮箱归属</h2>
          <article className="content-card compact"><h3>一次性令牌</h3><p>验证令牌只能使用一次，请勿转发给他人。</p></article>
          <article className="content-card compact"><h3>验证完成后</h3><p>使用注册邮箱和密码登录，即可在 Web、iOS、Android 与鸿蒙端共用账号。</p></article>
        </div>
        <div className="content-card form-card">
          <p className="eyebrow">FDEHUB ACCOUNT</p>
          <h2>邮箱验证</h2>
          <form className="site-form form-stack" onSubmit={submit}>
            <label>邮箱验证令牌
              <textarea value={token} onChange={event => setToken(event.target.value)} required minLength={32} maxLength={256} rows={4} placeholder="粘贴邮件中的验证令牌" autoComplete="off" />
            </label>
            <button className="site-button site-button-primary" type="submit" disabled={busy || token.trim().length < 32}>
              {busy ? '验证中…' : '验证邮箱'}
            </button>
          </form>
          {message ? <p className={`form-status form-status-${error ? 'error' : 'success'}`} role="status">{message}</p> : null}
          <p className="auth-switch"><Link href="/login">返回会员登录</Link></p>
        </div>
      </div></section>
    </>
  )
}
