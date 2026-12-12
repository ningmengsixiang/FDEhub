import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getPayloadClient } = vi.hoisted(() => ({ getPayloadClient: vi.fn() }))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))

import { listPublicItems } from '../src/server/public-listing'

describe('public community listing author fields', () => {
  beforeEach(() => getPayloadClient.mockReset())

  it('returns public author identity fields and never exposes email', async () => {
    const find = vi.fn().mockResolvedValue({
      docs: [{
        id: 41,
        title: 'FDE production story',
        slug: 'fde-production-story',
        summary: 'A public engineering practice.',
        topic: 'Agent',
        publishedAt: '2026-12-11T00:00:00Z',
        author: {
          id: 12,
          displayName: 'FDE Engineer',
          jobTitle: 'Forward Deployed Engineer',
          email: 'private@example.com',
        },
      }],
    })
    getPayloadClient.mockResolvedValue({ find })

    const items = await listPublicItems('community-posts')

    expect(items[0]).toMatchObject({
      id: 41,
      authorId: 12,
      authorName: 'FDE Engineer',
    })
    expect(items[0]).not.toHaveProperty('author')
    expect(items[0]).not.toHaveProperty('authorEmail')
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'community-posts',
      where: { and: [
        { status: { equals: 'published' } },
        { publishedAt: { less_than_equal: expect.any(String) } },
      ] },
      depth: 1,
      overrideAccess: false,
    }))
  })
})
