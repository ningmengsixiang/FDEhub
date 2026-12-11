import { describe, expect, it, vi } from 'vitest'
import { courseAwareMediaReadAccess } from '../src/access/media-access'

async function runAccess(user: unknown, responses: unknown[]) {
  const find = vi.fn()
  for (const response of responses) {
    if (response instanceof Error) find.mockRejectedValueOnce(response)
    else find.mockResolvedValueOnce(response)
  }
  const result = await courseAwareMediaReadAccess({
    req: { user, payload: { find } },
  } as never)
  return { result, find }
}

describe('course-aware media access', () => {
  it('allows visitors to read video assets for preview lessons in published courses only', async () => {
    const { result, find } = await runAccess(null, [
      { docs: [{ id: 201, course: 12, isPreview: true, videoAsset: 501 }] },
      { docs: [{ id: 12, status: 'published' }] },
    ])

    expect(result).toEqual({
      or: [
        { and: [{ isPublic: { equals: true } }, { scanStatus: { equals: 'clean' } }] },
        { and: [{ id: { in: [501] } }, { scanStatus: { equals: 'clean' } }] },
      ],
    })
    expect(find).toHaveBeenCalledTimes(2)
    expect(find).toHaveBeenNthCalledWith(1, expect.objectContaining({
      collection: 'lessons',
      pagination: false,
      depth: 0,
      overrideAccess: true,
    }))
    expect(find).toHaveBeenNthCalledWith(2, expect.objectContaining({
      collection: 'courses',
      where: { and: [{ id: { in: [12] } }, { status: { equals: 'published' } }] },
    }))
  })

  it('allows active members to read videos in courses they joined, not other courses', async () => {
    const { result, find } = await runAccess(
      { id: 7, collection: 'members', status: 'active' },
      [
        { docs: [{ id: 1, course: 12 }] },
        {
          docs: [
            { id: 201, course: 12, isPreview: false, videoAsset: 501 },
            { id: 202, course: 99, isPreview: false, videoAsset: 502 },
          ],
        },
        { docs: [{ id: 12, status: 'published' }] },
      ],
    )

    expect(result).toEqual({
      or: [
        { and: [{ isPublic: { equals: true } }, { scanStatus: { equals: 'clean' } }] },
        { and: [{ id: { in: [501] } }, { scanStatus: { equals: 'clean' } }] },
      ],
    })
    expect(find).toHaveBeenNthCalledWith(1, expect.objectContaining({
      collection: 'course-enrollments',
      where: { member: { equals: 7 } },
      overrideAccess: true,
    }))
    expect(find).toHaveBeenNthCalledWith(2, expect.objectContaining({
      collection: 'lessons',
      where: {
        and: [
          { status: { equals: 'published' } },
          { or: [{ isPreview: { equals: true } }, { course: { in: [12] } }] },
        ],
      },
    }))
  })

  it('does not grant private media when its course is offline', async () => {
    const { result } = await runAccess(null, [
      { docs: [{ id: 201, course: 12, isPreview: true, videoAsset: 501 }] },
      { docs: [] },
    ])

    expect(result).toEqual({ and: [{ isPublic: { equals: true } }, { scanStatus: { equals: 'clean' } }] })
  })

  it('fails closed when enrollment or content lookup fails', async () => {
    const { result } = await runAccess(
      { id: 7, collection: 'members', status: 'active' },
      [new Error('database unavailable')],
    )

    expect(result).toEqual({ and: [{ isPublic: { equals: true } }, { scanStatus: { equals: 'clean' } }] })
  })
})
