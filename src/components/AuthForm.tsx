'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

type Props = { mode: 'login' | 'register' }

export function AuthForm({ mode }: Props) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const isRegister = mode === 'register'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setError(false)

    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const email = String(form.get('email') || '').trim().toLowerCase()
    const password = String(form.get('password') || '')
    const body = isRegister
      ? {
          email,
          password,
          displayName: String(form.get('displayName') || ''),
          jobTitle: String(form.get('jobTitle') || ''),
          bio: String(form.get('bio') || ''),
          acceptedTerms: form.get('acceptedTerms') === 'on',
          website: String(form.get('website') || ''),
        }
      : { email, password }

    try {
      const response = await fetch(
        isRegister ? '/api/v1/members/register' : '/api/members/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify(body),
        },
      )
      const result = await response.json()

      if (!response.ok) {
        const details = result?.error?.message || result?.errors?.[0]?.message
        setError(true)
        setMessage(details || (isRegister ? '注册失败，请检查填写内容。' : '登录失败，请检查邮箱和密码。'))
      } else if (isRegister) {
        setMessage(result?.data?.message || '注册请求已提交，请查收验证邮件。')
        formElement.reset()
      } else {
        router.push('/dashboard')
      }
    } catch {
      setError(true)
      setMessage('网络暂时不可用，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <p className="site-eyebrow">{isRegister ? 'JOIN THE NETWORK' : 'MEMBER ACCESS'}</p>
      <h1>{isRegister ? '加入 FDEhub' : '欢迎回来'}</h1>
      <p className="site-lead">
        {isRegister
          ? '创建会员账号，参与工程实践讨论、分享交付经验并沉淀专业能力。'
          : '登录你的 FDEhub 会员账号，继续参与工程协作与社区交流。'}
      </p>
      <form className="site-form" onSubmit={submit}>
        {isRegister ? (
          <>
            <label>显示名称
              <input name="displayName" required minLength={2} maxLength={80} placeholder="社区显示名称" />
            </label>
            <label>职业 / 岗位
              <input name="jobTitle" maxLength={120} placeholder="例如：Forward Deployed Engineer" />
            </label>
          </>
        ) : null}
        <label>邮箱
          <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="name@example.com" />
        </label>
        <label>密码
          <input
            name="password"
            type="password"
            required
            minLength={isRegister ? 12 : 1}
            maxLength={128}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            placeholder={isRegister ? '至少 12 位' : '输入密码'}
          />
        </label>
        {isRegister ? (
          <>
            <label>个人简介
              <textarea name="bio" rows={3} maxLength={600} placeholder="简单介绍你的专业方向（选填）" />
            </label>
            <label className="site-checkbox">
              <input name="acceptedTerms" type="checkbox" required />
              <span>我同意会员条款与隐私政策，并理解注册后需要完成邮箱验证。</span>
            </label>
            <label className="honeypot" aria-hidden="true">Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </>
        ) : null}
        <button className="site-button site-button-primary" type="submit" disabled={busy}>
          {busy ? '处理中…' : isRegister ? '创建会员账号' : '登录'}
        </button>
        {message ? <p className={`form-status form-status-${error ? 'error' : 'success'}`} role="status">{message}</p> : null}
      </form>
      <p className="auth-switch">
        {isRegister ? '已经有账号？' : '还没有账号？'}{' '}
        <Link href={isRegister ? '/login' : '/register'}>{isRegister ? '直接登录' : '注册成为会员'}</Link>
      </p>
    </div>
  )
}
