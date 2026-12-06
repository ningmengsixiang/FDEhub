'use client'

import { useState, type FormEvent } from 'react'

export function NewsletterForm() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const email = String(form.get('email') || '').trim()
    setBusy(true)
    setMessage('')
    setSuccess(false)

    try {
      const response = await fetch('/api/v1/subscriptions', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, consent: form.get('consent') === 'on' }),
      })
      const result = await response.json()
      if (!response.ok) {
        setMessage(result?.error?.message || '提交失败，请稍后重试。')
      } else {
        setSuccess(true)
        setMessage(result?.data?.message || '请查收邮件并完成订阅确认。')
        formElement.reset()
      }
    } catch {
      setMessage('网络暂时不可用，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="newsletter-form" onSubmit={submit}>
      <label className="newsletter-email">
        <span className="sr-only">订阅邮箱</span>
        <input type="email" name="email" required maxLength={254} placeholder="你的邮箱地址" />
      </label>
      <label className="newsletter-consent">
        <input type="checkbox" name="consent" required />
        <span>我同意接收 FDEhub 更新，并可随时退订。</span>
      </label>
      <button className="site-button site-button-primary" type="submit" disabled={busy}>
        {busy ? '提交中…' : '订阅更新'}
      </button>
      {message ? <p className={success ? 'form-status form-status-success' : 'form-status form-status-error'} role="status">{message}</p> : null}
    </form>
  )
}
