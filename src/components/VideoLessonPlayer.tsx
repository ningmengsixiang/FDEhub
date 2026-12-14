'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

type SavedProgress = { lastPositionSeconds?: number; durationSeconds?: number | null }

export function VideoLessonPlayer({ lessonId, src }: { lessonId: string | number; src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const lastSavedAt = useRef(0)
  const restored = useRef(false)
  const [resumeMessage, setResumeMessage] = useState('')
  const endpoint = '/api/v1/me/lessons/' + encodeURIComponent(String(lessonId)) + '/progress'

  useEffect(() => {
    let active = true
    fetch(endpoint, { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) return null
        const result = await response.json()
        if (!response.ok) throw new Error('无法读取视频续播进度')
        return result?.data?.progress as SavedProgress | undefined
      })
      .then((progress) => {
        if (!active) return
        const position = Number(progress?.lastPositionSeconds || 0)
        if (position > 0) {
          const video = videoRef.current
          if (video) {
            const restore = () => {
              if (restored.current) return
              if (Number.isFinite(video.duration) && video.duration > 0) {
                video.currentTime = Math.min(position, Math.max(0, video.duration - 1))
                restored.current = true
                setResumeMessage('已从上次学习位置继续（' + Math.floor(position / 60) + ' 分 ' + Math.floor(position % 60) + ' 秒）。')
              }
            }
            if (video.readyState >= 1) restore()
            else video.addEventListener('loadedmetadata', restore, { once: true })
          }
        }
      })
      .catch(() => { /* Resume is best-effort; playback remains available. */ })
    return () => { active = false }
  }, [endpoint])

  const savePosition = useCallback(async (force = false) => {
    const video = videoRef.current
    if (!video || !Number.isFinite(video.currentTime) || video.currentTime < 1) return
    const now = Date.now()
    if (!force && now - lastSavedAt.current < 15000) return
    lastSavedAt.current = now
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? Math.floor(video.duration) : undefined
    try {
      await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ lastPositionSeconds: Math.floor(video.currentTime), ...(duration ? { durationSeconds: duration } : {}) }),
        keepalive: force,
      })
    } catch { /* Playback must not be interrupted by progress persistence. */ }
  }, [endpoint])

  return <div className="lesson-video-player">
    <video ref={videoRef} className="lesson-video" controls preload="metadata" src={src}
      onTimeUpdate={() => { void savePosition() }}
      onPause={() => { void savePosition(true) }}
      onEnded={() => { void savePosition(true) }}>
      当前浏览器不支持视频播放。
    </video>
    {resumeMessage ? <p className="lesson-resume-message" role="status">{resumeMessage}</p> : null}
  </div>
}
