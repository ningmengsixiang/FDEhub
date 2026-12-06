'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

type Props = {
  mode: 'confirm' | 'unsubscribe'
  token: string
}

export function SubscriptionActionForm({ mode, token }: Props) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)

  async function submit() {
    setBusy(true)
    setMessage('')
    setError(false)
    const endpoint = mode === 'confirm'
      ? '/api/v1/subscriptions/confirm'
      : '/api/v1/subscriptions/unsubscribe'
    const successPath = mode === 'confirm'
      ? '/subscription/confirmed'
      : '/subscription/unsubscribed'

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(true)
        setMessage(result?.error?.message || '链接无效或已过期。')
      } else {
        router.replace(successPath)
      }
    } catch {
      setError(true)
      setMessage('网络暂时不可用，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="subscription-action">
      <button className="site-button site-button-primary" type="button" disabled={busy || !token} onClick={submit}>
        {busy ? '处理中…' : mode === 'confirm' ? '确认订阅' : '确认退订'}
      </button>
      {message ? <p className={error ? 'form-status form-status-error' : 'form-status form-status-success'} role="status">{message}</p> : null}
    </div>
  )
}
