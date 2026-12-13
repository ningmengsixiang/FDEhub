'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function CourseEnrollButton({ courseId, enrolled = false }: { courseId: string | number; enrolled?: boolean }) {
  const [isEnrolled, setIsEnrolled] = useState(enrolled)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const router = useRouter()

  async function enroll() {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/v1/me/courses', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ courseId }),
      })
      const result = await response.json()
      if (response.status === 401) {
        router.push('/login?next=' + encodeURIComponent(window.location.pathname))
        return
      }
      if (!response.ok) throw new Error(result?.error?.message || '暂时无法加入课程。')
      setIsEnrolled(true)
      setMessage(result?.data?.alreadyEnrolled ? '你已加入该课程，可以继续学习。' : '加入成功，开始你的学习吧。')
      router.refresh()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '加入课程失败，请稍后重试。')
    } finally {
      setBusy(false)
    }
  }

  if (isEnrolled) return <div className="course-enrolled-state"><span className="material-symbols-rounded">task_alt</span><span>已加入课程</span></div>
  return <div className="course-enroll-action"><button className="site-button site-button-primary" type="button" disabled={busy} onClick={enroll}>{busy ? '正在加入…' : '免费加入课程'}</button>{message ? <p className="form-status" role="status">{message}</p> : null}</div>
}
