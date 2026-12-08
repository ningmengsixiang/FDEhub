import { describe, expect, it } from 'vitest'
import { calculateLessonProgress, isCourseComplete, isLessonComplete } from '../src/server/learning-progress'

describe('learning progress rules', () => {
  it('calculates and clamps playback progress using trusted duration', () => {
    expect(calculateLessonProgress(125, 900)).toEqual({
      positionSeconds: 125,
      durationSeconds: 900,
      progressPercent: 13.89,
    })
    expect(calculateLessonProgress(1200, 900)).toEqual({
      positionSeconds: 900,
      durationSeconds: 900,
      progressPercent: 100,
    })
  })

  it('handles invalid duration without producing NaN or infinity', () => {
    expect(calculateLessonProgress(30, 0)).toEqual({
      positionSeconds: 30,
      durationSeconds: 0,
      progressPercent: 0,
    })
  })

  it('requires every published lesson to be complete', () => {
    expect(isCourseComplete([1, 2, 3], [1, 2])).toBe(false)
    expect(isCourseComplete([1, 2, 3], [1, 2, 3])).toBe(true)
    expect(isCourseComplete([], [])).toBe(false)
  })

  it('compares relationship IDs independent of number/string representation', () => {
    expect(isCourseComplete([1, '2'], ['1', 2])).toBe(true)
  })
})

describe('lesson completion threshold', () => {
  it('marks lessons complete at or above 90 percent', () => {
    expect(isLessonComplete(89.99)).toBe(false)
    expect(isLessonComplete(90)).toBe(true)
    expect(isLessonComplete(100)).toBe(true)
  })

  it('preserves completion once a completion timestamp exists', () => {
    expect(isLessonComplete(0, '2026-12-08T00:00:00.000Z')).toBe(true)
  })

  it('does not treat non-finite progress as complete', () => {
    expect(isLessonComplete(Number.NaN)).toBe(false)
    expect(isLessonComplete(Number.POSITIVE_INFINITY)).toBe(false)
  })
})
