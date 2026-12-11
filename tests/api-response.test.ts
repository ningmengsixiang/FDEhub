import { describe, expect, it } from 'vitest'
import { getRequestId } from '../src/server/api-response'

describe('API request identifiers', () => {
  it('preserves a safe caller supplied request ID', () => {
    expect(getRequestId(new Headers({ 'x-request-id': 'mobile-ios:trace_123' }))).toBe('mobile-ios:trace_123')
  })

  it('replaces invalid request IDs with a UUID', () => {
    const id = getRequestId(new Headers({ 'x-request-id': 'bad id with spaces' }))
    expect(id).toMatch(/^[0-9a-f-]{36}$/i)
  })

  it('creates a request ID when none is supplied', () => {
    const id = getRequestId(new Headers())
    expect(id).toMatch(/^[0-9a-f-]{36}$/i)
  })
})
