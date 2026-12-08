import { describe, expect, it } from 'vitest'
import { parseCourseListQuery } from '../src/server/course-query'

describe('course list query parsing', () => {
  it('uses stable defaults for missing and malformed pagination values', () => {
    expect(parseCourseListQuery(new URLSearchParams('page=NaN&limit=Infinity'))).toEqual({ page: 1, limit: 20 })
    expect(parseCourseListQuery(new URLSearchParams('page=-2&limit=0'))).toEqual({ page: 1, limit: 1 })
  })

  it('clamps pagination to the public API limits', () => {
    expect(parseCourseListQuery(new URLSearchParams('page=2000&limit=500'))).toEqual({ page: 1000, limit: 50 })
  })

  it('trims search text and accepts only known levels', () => {
    expect(parseCourseListQuery(new URLSearchParams('q=%20agent%20&level=advanced'))).toEqual({ page: 1, limit: 20, search: 'agent', level: 'advanced' })
    expect(parseCourseListQuery(new URLSearchParams('level=admin'))).toEqual({ page: 1, limit: 20 })
  })
})
