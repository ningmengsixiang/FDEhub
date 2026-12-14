'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'

export function NewCourseForm() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [summary, setSummary] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function createCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const response = await fetch('/api/v1/admin/courses', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title, slug, summary }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.message || '创建课程失败。')
      router.push('/learning-ops/courses/' + result.data.id)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '创建课程失败。') }
    finally { setBusy(false) }
  }
  return <main className="course-editor"><header className="course-editor-header"><div><p className="eyebrow">FDEHUB · ACADEMY</p><h1>新建课程</h1><p>先建立课程基本信息，再进入课程编辑器维护章节与课时。</p></div><Link href="/learning-ops">返回运营中心</Link></header><form className="course-editor-panel" onSubmit={createCourse}><label>课程名称<input required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="例如：FDE 工程实践入门" /></label><label>课程标识（URL）<input required value={slug} onChange={(event) => setSlug(event.target.value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'))} placeholder="fde-engineering-basics" /></label><label>课程简介<textarea required maxLength={1000} rows={4} value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="说明课程目标、适合人群与主要内容" /></label><p className="course-editor-note">V1.0 所有课程均为免费课程，不设置价格或支付入口。</p>{error ? <p className="course-editor-error" role="alert">{error}</p> : null}<button className="learning-ops-primary" type="submit" disabled={busy}>{busy ? '正在创建…' : '创建课程并继续编辑'}</button></form></main>
}
