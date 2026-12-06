'use client'

import { useState, type FormEvent } from 'react'

type FormStatus = { kind: 'idle' | 'error' | 'success'; message: string }

export function InquiryForm() {
  const [status, setStatus] = useState<FormStatus>({ kind: 'idle', message: '' })
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setStatus({ kind: 'idle', message: '' })
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const payload = {
      serviceType: String(form.get('serviceType') || 'other'),
      description: String(form.get('description') || ''),
      contactEmail: String(form.get('contactEmail') || ''),
      contactPhone: String(form.get('contactPhone') || ''),
      displayName: String(form.get('displayName') || ''),
      company: String(form.get('company') || ''),
      industry: String(form.get('industry') || ''),
      consent: form.get('consent') === 'on',
      website: String(form.get('website') || ''),
    }

    try {
      const response = await fetch('/api/v1/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      })
      const result = await response.json()
      if (!response.ok) {
        const message = result?.error?.message || '提交失败，请检查填写内容后重试。'
        setStatus({ kind: 'error', message })
      } else {
        setStatus({
          kind: 'success',
          message: result?.data?.inquiryNo
            ? `申请已提交，编号：${result.data.inquiryNo}`
            : '申请已提交，我们会通过你留下的联系方式联系你。',
        })
        formElement.reset()
      }
    } catch {
      setStatus({ kind: 'error', message: '网络暂时不可用，请稍后重试。' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="site-form" onSubmit={submit}>
      <label>咨询类型
        <select name="serviceType" required defaultValue="ai_deployment">
          <option value="ai_deployment">企业 AI Agent 部署</option>
          <option value="enterprise_ai">企业 AI 方案落地</option>
          <option value="architecture">技术架构评审</option>
          <option value="career">FDE 职业发展</option>
          <option value="other">其他合作</option>
        </select>
      </label>
      <label>称呼
        <input name="displayName" maxLength={100} placeholder="你的称呼" />
      </label>
      <label>企业 / 团队
        <input name="company" maxLength={160} placeholder="企业或团队名称" />
      </label>
      <label>行业
        <input name="industry" maxLength={120} placeholder="例如：制造业、专业服务" />
      </label>
      <label>联系邮箱
        <input name="contactEmail" type="email" maxLength={254} placeholder="name@company.com" />
      </label>
      <label>联系电话
        <input name="contactPhone" maxLength={40} placeholder="可选" />
      </label>
      <label>需求描述
        <textarea name="description" minLength={10} maxLength={5000} required rows={6} placeholder="说明业务场景、当前问题、目标和预期时间..." />
      </label>
      <label className="site-checkbox">
        <input name="consent" type="checkbox" required />
        <span>我同意 FDEhub 为联系本次咨询而处理我提交的信息。</span>
      </label>
      <label className="honeypot" aria-hidden="true">Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <button className="site-button site-button-primary" disabled={busy} type="submit">
        {busy ? '提交中…' : '提交合作申请'}
      </button>
      {status.message ? (
        <p className={`form-status form-status-${status.kind}`} role="status">{status.message}</p>
      ) : null}
    </form>
  )
}
