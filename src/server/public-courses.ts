import type { Where } from 'payload'
import { getPayloadClient } from './get-payload'

export type PublishedCourseCard = {
  id: string | number
  title: string
  summary: string
  level: 'beginner' | 'intermediate' | 'advanced'
  durationMinutes: number
  instructorName: string
  coverImageUrl?: string
}

export async function listPublishedCourses(
  limit = 6,
  query = '',
): Promise<PublishedCourseCard[]> {
  try {
    const payload = await getPayloadClient()
    const clauses: Where[] = [{ status: { equals: 'published' } }]
    const search = query.trim().slice(0, 100)
    if (search) {
      clauses.push({
        or: [
          { title: { like: search } },
          { summary: { like: search } },
        ],
      })
    }

    const result = await payload.find({
      collection: 'courses',
      where: { and: clauses },
      page: 1,
      limit: Math.max(1, Math.min(50, limit)),
      sort: '-publishedAt',
      depth: 1,
      overrideAccess: true,
    })

    return result.docs.map((course) => {
      const cover = course.coverImage
      const coverIsPublicAndClean = Boolean(cover && typeof cover === 'object' && 'isPublic' in cover && cover.isPublic === true && 'scanStatus' in cover && cover.scanStatus === 'clean')
      const coverImageUrl = coverIsPublicAndClean && cover && typeof cover === 'object' && 'url' in cover && typeof cover.url === 'string'
        ? cover.url
        : undefined
      return {
        id: course.id,
        title: course.title,
        summary: course.summary,
        level: course.level || 'beginner',
        durationMinutes: Number(course.durationMinutes || 0),
        instructorName: course.instructorName || 'FDEhub 教学团队',
        ...(coverImageUrl ? { coverImageUrl } : {}),
      }
    })
  } catch (error) {
    console.error('Published course listing failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return []
  }
}
