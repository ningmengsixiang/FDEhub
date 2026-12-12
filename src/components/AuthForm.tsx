'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

type Props = { mode: 'login' | 'register'; redirectTo?: string }

export function AuthForm({ mode, redirectTo = '/dashboard' }: Props) {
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
        isRegister ? '/api/v1/members/register' : '/api/v1/auth/login',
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
        router.push(redirectTo)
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
        <div className="breadcrumbs"><Link href="/">首页</Link><span>/</span><span>{isRegister ? '加入 FDEhub' : '会员登录'}</span></div>
        <p className="eyebrow">{isRegister ? 'MEMBER ACCESS' : 'WELCOME BACK'}</p>
        <h1>{isRegister ? <>加入 FDEhub，<br />开始你的 FDE 成长之旅。</> : <>欢迎回来，<br />继续你的 FDE 成长之旅。</>}</h1>
        <p className="lead">
          {isRegister
            ? '填写基础资料与关注方向，开启专业学习、工程实践和社区协作。'
            : '登录你的 FDEhub 会员账号，继续参与工程协作与社区交流。'}
        </p>
      </div></section>
      <section className="section"><div className="wrap form-layout">
        <div>
          <p className="eyebrow">WHY JOIN</p>
          <h2>让你的能力被看见，<br />让你的经验产生连接。</h2>
          <article className="content-card compact"><h3>专业成长</h3><p>通过结构化知识与工程实践，持续提升场景理解和系统交付能力。</p></article>
          <article className="content-card compact"><h3>项目协作</h3><p>找到互补的专业伙伴，围绕行业问题与真实项目开展协作。</p></article>
          <article className="content-card compact"><h3>经验沉淀</h3><p>将实践方法转化为模板、案例与可复用的解决方案。</p></article>
        </div>
        <div className="content-card form-card">
          <p className="eyebrow">{isRegister ? 'MEMBER PROFILE' : 'MEMBER ACCESS'}</p>
          <h2>{isRegister ? '申请加入' : '会员登录'}</h2>
          <form className="site-form form-stack" onSubmit={submit}>
            {isRegister ? (
              <>
                <label>显示名称
                  <input name="displayName" required minLength={2} maxLength={80} placeholder="社区显示名称" />
                </label>
                <label>职业 / 岗位
                  <input name="jobTitle" maxLength={120} placeholder="例如：前沿部署工程师" />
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
                <label className="honeypot" aria-hidden="true">网站
                  <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </>
            ) : null}
            <button className="site-button site-button-primary" type="submit" disabled={busy}>
              {busy ? '处理中…' : isRegister ? '创建会员账号' : '登录'}
            </button>
            {message ? <p className={`form-status form-status-${error ? 'error' : 'success'}`} role="status">{message}</p> : null}
          </form>
          {!isRegister ? (
            <p className="auth-switch"><Link href="/forgot-password">忘记密码？</Link></p>
          ) : (
            <p className="auth-switch"><Link href="/verify-email">已经收到验证令牌？验证邮箱</Link></p>
          )}
          <p className="auth-switch">
            {isRegister ? '已经有账号？' : '还没有账号？'}{' '}
            <Link href={isRegister ? '/login' : '/register'}>{isRegister ? '直接登录' : '注册成为会员'}</Link>
          </p>
        </div>
      </div></section>
    </>
  )
}
