'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type InquiryStatus = 'new' | 'need_info' | 'evaluating' | 'contacted' | 'closed'

type InquiryItem = {
  id: string | number
  inquiryNo: string
  serviceType: string
  description: string
  company?: string | null
  status: InquiryStatus
  statusLabel: string
  submittedAt: string
  updatedAt: string
  closedAt?: string | null
}

const typeLabels: Record<string, string> = {
  career: '职业发展',
  architecture: '技术架构评审',
  ai_deployment: 'AI Agent 部署',
  enterprise_ai: '企业 AI 落地',
  other: '其他合作',
}

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('zh-CN')
}

export function MemberInquiryPanel() {
  const [items, setItems] = useState<InquiryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetch('/api/v1/me/inquiries?limit=30', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json()
        if (!response.ok) throw new Error(result?.error?.message || '无法读取咨询申请。')
        return (result?.data?.items || []) as InquiryItem[]
      })
      .then((data) => { if (active) setItems(data) })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : '咨询记录暂时无法加载。')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <section className="workspace-section member-inquiry-panel">
      <div className="workspace-section-heading">
        <div>
          <span className="cyber-label">MY CONSULTATION REQUESTS</span>
          <h2>我的咨询意向</h2>
          <p>查看本人提交的咨询申请与当前跟进状态。</p>
        </div>
        <Link className="text-action" href="/consulting">发起新咨询 ↗</Link>
      </div>

      {loading ? <div className="member-activity-empty">正在同步你的咨询申请…</div> : null}
      {!loading && error ? <div className="member-activity-empty member-activity-error">{error}</div> : null}
      {!loading && !error && items.length === 0 ? (
        <div className="member-activity-empty">
          <span className="material-symbols-rounded">support_agent</span>
          <h3>还没有咨询申请</h3>
          <p>你提交的职业发展、技术架构或企业 AI 落地申请会在这里显示。</p>
          <Link className="site-button site-button-primary" href="/consulting">提交咨询意向</Link>
          <small>匿名提交或登录前提交的历史申请不会自动关联到会员账号。</small>
        </div>
      ) : null}
      {!loading && !error && items.length > 0 ? (
        <div className="member-inquiry-list">
          {items.map((item) => (
            <article className="member-inquiry-card" key={item.id}>
              <div className="member-inquiry-header">
                <div>
                  <span className="cyber-label">{item.inquiryNo}</span>
                  <h3>{typeLabels[item.serviceType] || '合作咨询'}{item.company ? ' · ' + item.company : ''}</h3>
                </div>
                <span className={'inquiry-status inquiry-status-' + item.status}>{item.statusLabel}</span>
              </div>
              <p>{item.description}</p>
              <div className="member-inquiry-meta">
                <span>提交时间：{formatDate(item.submittedAt)}</span>
                <span>最近更新：{formatDate(item.updatedAt)}</span>
                {item.closedAt ? <span>结束时间：{formatDate(item.closedAt)}</span> : null}
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  )
}
