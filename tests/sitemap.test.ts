import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getPayloadClient } = vi.hoisted(() => ({ getPayloadClient: vi.fn() }))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))
vi.mock('next/cache', () => ({
  unstable_cache: (callback: (...args: never[]) => unknown) => callback,
}))

import sitemap, { dynamic } from '../src/app/sitemap'

describe('dynamic sitemap generation', () => {
  beforeEach(() => getPayloadClient.mockReset())

  it('is rendered at request time and queries only content whose publish time has arrived', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [], hasNextPage: false })
    getPayloadClient.mockResolvedValue({ find })

    const entries = await sitemap()

    expect(dynamic).toBe('force-dynamic')
    expect(entries.some((entry) => entry.url.endsWith('/community'))).toBe(true)
    expect(find).toHaveBeenCalledTimes(6)

    for (const [args] of find.mock.calls) {
      const where = JSON.stringify(args.where)
      expect(where).toContain('publishedAt')
      expect(where).toContain('less_than_equal')
    }
  })
})
