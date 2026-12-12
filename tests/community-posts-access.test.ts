import { describe, expect, it } from 'vitest'
import { CommunityPosts } from '../src/collections/CommunityPosts'

const readAccess = CommunityPosts.access?.read as unknown as (args: { req: { user: unknown } }) => unknown

describe('community post collection read access respects scheduled publish time', () => {
  it('hides future-dated published posts from anonymous visitors', () => {
    expect(readAccess({ req: { user: null } })).toEqual({
      and: [
        { status: { equals: 'published' } },
        { publishedAt: { less_than_equal: expect.any(String) } },
      ],
    })
  })

  it('shows public posts and the current member own posts only', () => {
    expect(readAccess({ req: { user: { id: 7, collection: 'members', status: 'active' } } })).toEqual({
      or: [
        {
          and: [
            { status: { equals: 'published' } },
            { publishedAt: { less_than_equal: expect.any(String) } },
          ],
        },
        { author: { equals: 7 } },
      ],
    })
  })

  it('preserves full read access for authorized moderators', () => {
    expect(readAccess({ req: { user: { id: 'reviewer-1', collection: 'users', role: 'reviewer' } } })).toBe(true)
  })
})
