import { describe, expect, it } from 'vitest'
import { getSafeReturnPath } from '../src/server/safe-return-path'

describe('safe login return path', () => {
  it('allows local FDEhub paths with query strings', () => {
    expect(getSafeReturnPath('/academy/courses/12?lesson=3')).toBe('/academy/courses/12?lesson=3')
  })

  it('falls back for empty, external, protocol-relative and backslash paths', () => {
    expect(getSafeReturnPath()).toBe('/dashboard')
    expect(getSafeReturnPath('https://evil.example')).toBe('/dashboard')
    expect(getSafeReturnPath('//evil.example')).toBe('/dashboard')
    expect(getSafeReturnPath('/\\evil.example')).toBe('/dashboard')
    expect(getSafeReturnPath('/%2f%2fevil.example')).toBe('/dashboard')
    expect(getSafeReturnPath('/%5cevil.example')).toBe('/dashboard')
  })

  it('rejects literal and encoded header-injection characters', () => {
    expect(getSafeReturnPath('/dashboard%0d%0aLocation:evil')).toBe('/dashboard')
    expect(getSafeReturnPath('/dashboard\r\nLocation: https://evil.example')).toBe('/dashboard')
  })
})
