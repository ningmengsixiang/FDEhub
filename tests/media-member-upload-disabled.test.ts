import { describe, expect, it } from 'vitest'
import { Media } from '../src/collections/Media'

describe('member media upload remains disabled', () => {
  const canCreate = Media.access?.create as unknown as (args: {
    req: { user?: { id: number; collection: string; role?: string; status?: string } | null }
  }) => boolean

  it('does not allow an active member account to create Payload media records', () => {
    expect(canCreate({
      req: { user: { id: 42, collection: 'members', status: 'active' } },
    })).toBe(false)
  })

  it('does not allow a suspended member account to create Payload media records', () => {
    expect(canCreate({
      req: { user: { id: 42, collection: 'members', status: 'suspended' } },
    })).toBe(false)
  })

  it('does not allow anonymous visitors to create Payload media records', () => {
    expect(canCreate({ req: { user: null } })).toBe(false)
  })

  it('keeps content-author staff as the only non-reviewer creation path', () => {
    expect(canCreate({
      req: { user: { id: 7, collection: 'users', role: 'author' } },
    })).toBe(true)
  })
})
