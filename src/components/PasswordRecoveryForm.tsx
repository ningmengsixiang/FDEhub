'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'

type Props = { mode: 'forgot' | 'reset'; token?: string }

export function PasswordRecoveryForm({ mode, token = '' }: Props) {
  const router = useRouter()
  const isForgot = mode === 'forgot'
  const missingToken = !isForgot && !token
  useEffect(() => {
    if (mode === 'reset' && token && window.location.search) {
      // The server already received the one-time token; keep it out of browser history.
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
  }, [mode, token])

  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(
    missingToken ? '重置链接缺少有效令牌，请重新申请密码重置邮件。' : '',
  )
  const [error, setError] = useState(missingToken)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setMessage('')
    setError(false)

    const email = String(form.get('email') || '').trim().toLowerCase()
    const password = String(form.get('password') || '')
    const confirmPassword = String(form.get('confirmPassword') || '')

    if (!isForgot && password !== confirmPassword) {
      setError(true)
      setMessage('两次输入的密码不一致，请重新确认。')
      setBusy(false)
      return
    }

    try {
      const response = await fetch(
        isForgot ? '/api/v1/auth/forgot-password' : '/api/v1/auth/reset-password',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify(isForgot ? { email } : { token, password }),
        },
      )
      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        setError(true)
        setMessage(result?.error?.message || '请求未能完成，请稍后重试。')
      } else if (isForgot) {
        setMessage(result?.data?.message || '如果该邮箱已注册且符合条件，系统会发送一封密码重置邮件。')
        formElement.reset()
      } else {
        setMessage('密码已重置，正在进入会员中心。')
        router.replace('/dashboard')
        router.refresh()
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
        <div className="breadcrumbs">
          <Link href="/">首页</Link><span>/</span>
          <Link href="/login">会员登录</Link><span>/</span>
          <span>{isForgot ? '找回密码' : '重置密码'}</span>
        </div>
        <p className="eyebrow">MEMBER SECURITY</p>
        <h1>{isForgot ? <>找回会员密码，<br />重新连接 FDEhub。</> : <>设置一个新密码，<br />继续你的 FDE 成长之旅。</>}</h1>
        <p className="lead">
          {isForgot
            ? '输入注册邮箱，我们会发送一封安全的密码重置邮件。为保护账号隐私，系统不会透露邮箱是否已注册。'
            : '密码重置链接仅能使用一次，并会在 1 小时后失效。'}
        </p>
      </div></section>
      <section className="section"><div className="wrap form-layout">
        <div>
          <p className="eyebrow">ACCOUNT PROTECTION</p>
          <h2>保护你的会员账号</h2>
          <article className="content-card compact"><h3>一次性链接</h3><p>重置链接使用专属令牌，仅可成功使用一次。</p></article>
          <article className="content-card compact"><h3>限时有效</h3><p>邮件中的重置链接 1 小时后自动失效。</p></article>
          <article className="content-card compact"><h3>旧会话失效</h3><p>密码重置后，旧登录会话将结束，并为当前浏览器建立新的安全会话。</p></article>
        </div>
        <div className="content-card form-card">
          <p className="eyebrow">FDEHUB ACCOUNT</p>
          <h2>{isForgot ? '发送重置邮件' : '重置会员密码'}</h2>
          {!missingToken ? (
            <form className="site-form form-stack" onSubmit={submit}>
              {isForgot ? (
                <label>注册邮箱
                  <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="name@example.com" />
                </label>
              ) : (
                <>
                  <label>新密码
                    <input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" placeholder="至少 12 位" />
                  </label>
                  <label>确认新密码
                    <input name="confirmPassword" type="password" required minLength={12} maxLength={128} autoComplete="new-password" placeholder="再次输入新密码" />
                  </label>
                </>
              )}
              <button className="site-button site-button-primary" type="submit" disabled={busy}>
                {busy ? '处理中…' : isForgot ? '发送密码重置邮件' : '确认重置密码'}
              </button>
            </form>
          ) : null}
          {message ? <p className={`form-status form-status-${error ? 'error' : 'success'}`} role="status">{message}</p> : null}
          <p className="auth-switch"><Link href="/login">返回会员登录</Link></p>
        </div>
      </div></section>
    </>
  )
}
