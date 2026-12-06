'use client'

import { useState, type FormEvent } from 'react'

type Profile = {
  displayName?: string
  jobTitle?: string
  bio?: string
  focusAreas?: string[]
}

const options = [
  ['agent', 'AI Agent Engineering'],
  ['integration', 'Enterprise Integration'],
  ['rag', 'RAG & Data Engineering'],
  ['production', 'Production Engineering'],
  ['career', 'FDE Career'],
] as const

export function MemberProfileEditor({ profile, onSaved }: {
  profile: Profile
  onSaved: (profile: Profile) => void
}) {
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const focusAreas = form.getAll('focusAreas').map(String)
    setBusy(true)
    setMessage('')
    setError(false)

    try {
      const response = await fetch('/api/v1/members/me', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: String(form.get('displayName') || ''),
          jobTitle: String(form.get('jobTitle') || ''),
          bio: String(form.get('bio') || ''),
          focusAreas,
        }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(true)
        setMessage(result?.error?.message || '资料保存失败。')
      } else {
        onSaved(result.data)
        setMessage('会员资料已更新。')
        setEditing(false)
      }
    } catch {
      setError(true)
      setMessage('网络暂时不可用，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  if (!editing) {
    return (
      <div className="profile-editor-actions">
        <button className="site-button" type="button" onClick={() => setEditing(true)}>编辑个人资料</button>
        {message ? <p className={`form-status form-status-${error ? 'error' : 'success'}`} role="status">{message}</p> : null}
      </div>
    )
  }

  return (
    <form className="site-form profile-editor" onSubmit={submit}>
      <label>显示名称
        <input name="displayName" required minLength={2} maxLength={80} defaultValue={profile.displayName || ''} />
      </label>
      <label>岗位 / 职业
        <input name="jobTitle" maxLength={120} defaultValue={profile.jobTitle || ''} />
      </label>
      <label>个人简介
        <textarea name="bio" rows={3} maxLength={600} defaultValue={profile.bio || ''} />
      </label>
      <fieldset className="focus-area-fieldset">
        <legend>关注方向（最多 5 项）</legend>
        {options.map(([value, label]) => (
          <label key={value} className="site-checkbox">
            <input
              type="checkbox"
              name="focusAreas"
              value={value}
              defaultChecked={profile.focusAreas?.includes(value)}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      {message ? <p className={`form-status form-status-${error ? 'error' : 'success'}`} role="status">{message}</p> : null}
      <div className="dashboard-actions">
        <button className="site-button site-button-primary" type="submit" disabled={busy}>
          {busy ? '保存中…' : '保存资料'}
        </button>
        <button className="site-button" type="button" onClick={() => setEditing(false)}>取消</button>
      </div>
    </form>
  )
}
