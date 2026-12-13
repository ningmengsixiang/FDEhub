'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export function LessonCompleteButton({ lessonId, completed = false }: { lessonId: string | number; completed?: boolean }) {
  const [done, setDone] = useState(completed)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const router = useRouter()

  useEffect(() => {
    let active = true
    fetch('/api/v1/me/lessons/' + encodeURIComponent(String(lessonId)) + '/progress', {
      credentials: 'same-origin',
    }).then(async (response) => {
      if (response.status === 401 || response.status === 403 || response.status === 404) return null
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.message || '无法读取学习进度。')
      return result?.data?.progress as { completed?: boolean } | undefined
    }).then((progress) => {
      if (active && progress?.completed) setDone(true)
    }).catch(() => {
      // Progress reading is non-blocking; the member can still mark the lesson complete.
    })
    return () => { active = false }
  }, [lessonId])

  async function completeLesson() {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/v1/me/lessons/' + encodeURIComponent(String(lessonId)) + '/progress', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ progressPercent: 100 }),
      })
      const result = await response.json()
      if (response.status === 401) {
        router.push('/login?next=' + encodeURIComponent(window.location.pathname))
        return
      }
      if (!response.ok) throw new Error(result?.error?.message || '无法保存学习进度。')
      setDone(true)
      setMessage('学习进度已保存。')
      router.refresh()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '保存失败，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  return <div className="lesson-progress-action">
    <button className={done ? 'site-button' : 'site-button site-button-primary'} type="button" disabled={busy || done} onClick={completeLesson}>
      <span className="material-symbols-rounded">{done ? 'check_circle' : 'task_alt'}</span>{busy ? '正在保存…' : done ? '本课时已完成' : '标记本课时完成'}
    </button>
    {message ? <p className="form-status" role="status">{message}</p> : null}
  </div>
}
