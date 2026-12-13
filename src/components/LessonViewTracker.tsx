'use client'

import { useEffect } from 'react'

export function LessonViewTracker({ lessonId }: { lessonId: string | number }) {
  useEffect(() => {
    let active = true
    fetch('/api/v1/me/lessons/' + encodeURIComponent(String(lessonId)) + '/progress', {
      method: 'POST',
      credentials: 'same-origin',
    }).then((response) => {
      if (!response.ok && response.status !== 401 && response.status !== 403) {
        throw new Error('Unable to track lesson view')
      }
    }).catch(() => {
      // Tracking is best-effort and must never block lesson content.
    })
    return () => { active = false }
  }, [lessonId])

  return null
}
