export type LessonProgressSnapshot = {
  positionSeconds: number
  durationSeconds: number
  progressPercent: number
}

export function calculateLessonProgress(positionSeconds: number, durationSeconds: number): LessonProgressSnapshot {
  const safeDuration = Number.isFinite(durationSeconds) ? Math.max(0, durationSeconds) : 0
  const safePosition = Number.isFinite(positionSeconds) ? Math.max(0, positionSeconds) : 0
  const position = safeDuration > 0 ? Math.min(safePosition, safeDuration) : safePosition
  return {
    positionSeconds: position,
    durationSeconds: safeDuration,
    progressPercent: safeDuration > 0 ? Math.min(100, Math.round((position / safeDuration) * 10000) / 100) : 0,
  }
}

export function isCourseComplete(
  publishedLessonIds: Array<string | number>,
  completedLessonIds: Array<string | number>,
): boolean {
  if (publishedLessonIds.length === 0) return false
  const completed = new Set(completedLessonIds.map(String))
  return publishedLessonIds.every((id) => completed.has(String(id)))
}

export function isLessonComplete(progressPercent: number, completedAt?: string | Date | null): boolean {
  return Boolean(completedAt) || (Number.isFinite(progressPercent) && progressPercent >= 90)
}
