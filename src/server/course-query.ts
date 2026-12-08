export type CourseLevel = 'beginner' | 'intermediate' | 'advanced'

export type CourseListQuery = {
  page: number
  limit: number
  search?: string
  level?: CourseLevel
}

function boundedInteger(value: string | null, fallback: number, min: number, max: number): number {
  if (value === null || value.trim() === '') return fallback
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed)) return fallback
  return Math.max(min, Math.min(max, parsed))
}

export function parseCourseListQuery(params: URLSearchParams): CourseListQuery {
  const rawSearch = params.get('q')?.trim().slice(0, 100)
  const rawLevel = params.get('level')
  const level = rawLevel === 'beginner' || rawLevel === 'intermediate' || rawLevel === 'advanced' ? rawLevel : undefined
  return {
    page: boundedInteger(params.get('page'), 1, 1, 1000),
    limit: boundedInteger(params.get('limit'), 20, 1, 50),
    ...(rawSearch ? { search: rawSearch } : {}),
    ...(level ? { level } : {}),
  }
}
