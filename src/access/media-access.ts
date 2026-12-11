import type { Access, Where } from 'payload'
import { canReviewContent } from './rbac'

function relationshipID(value: unknown): string | number | null {
  if (typeof value === 'string' || typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = value.id
    if (typeof id === 'string' || typeof id === 'number') return id
  }
  return null
}

/**
 * Media linked to published course videos is readable only when the lesson is
 * explicitly previewable or the active member is enrolled in that course.
 * The course must be published and the media security review must be clean.
 */
export const courseAwareMediaReadAccess: Access = async ({ req }): Promise<boolean | Where> => {
  if (canReviewContent(req.user)) return true

  if (req.user?.collection === 'users') {
    const cleanMedia: Where = { scanStatus: { equals: 'clean' } }
    return {
      or: [
        {
          and: [
            { isPublic: { equals: true } },
            cleanMedia,
          ],
        },
        {
          and: [
            { uploadedBy: { equals: req.user.id } },
            cleanMedia,
          ],
        },
      ],
    }
  }

  try {
    const enrolledCourseIDs: Array<string | number> = []
    if (req.user?.collection === 'members' && req.user.status === 'active') {
      const enrollments = await req.payload.find({
        collection: 'course-enrollments',
        where: { member: { equals: req.user.id } },
        pagination: false,
        depth: 0,
        overrideAccess: true,
      })
      for (const enrollment of enrollments.docs) {
        const id = relationshipID(enrollment.course)
        if (id !== null) enrolledCourseIDs.push(id)
      }
    }

    const lessonVisibility: Where[] = [{ isPreview: { equals: true } }]
    if (enrolledCourseIDs.length) {
      lessonVisibility.push({ course: { in: enrolledCourseIDs } })
    }

    const lessons = await req.payload.find({
      collection: 'lessons',
      where: {
        and: [
          { status: { equals: 'published' } },
          { or: lessonVisibility },
        ],
      },
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })

    const lessonCourseIDs = [...new Set(
      lessons.docs
        .map((lesson) => relationshipID(lesson.course))
        .filter((id): id is string | number => id !== null),
    )]
    const publicCleanMedia: Where = {
      and: [
        { isPublic: { equals: true } },
        { scanStatus: { equals: 'clean' } },
      ],
    }
    if (!lessonCourseIDs.length) return publicCleanMedia

    const publishedCourses = await req.payload.find({
      collection: 'courses',
      where: {
        and: [
          { id: { in: lessonCourseIDs } },
          { status: { equals: 'published' } },
        ],
      },
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    const publishedCourseIDs = new Set(
      publishedCourses.docs.map((course) => String(course.id)),
    )

    const allowedMediaIDs = [...new Set(
      lessons.docs
        .filter((lesson) => {
          const courseID = relationshipID(lesson.course)
          return courseID !== null && publishedCourseIDs.has(String(courseID))
        })
        .map((lesson) => relationshipID(lesson.videoAsset))
        .filter((id): id is string | number => id !== null),
    )]

    if (!allowedMediaIDs.length) return publicCleanMedia
    const clauses: Where[] = [
      publicCleanMedia,
      {
        and: [
          { id: { in: allowedMediaIDs } },
          { scanStatus: { equals: 'clean' } },
        ],
      },
    ]
    return { or: clauses }
  } catch {
    // Fail closed: a temporary database/access error must not grant private files.
    return {
      and: [
        { isPublic: { equals: true } },
        { scanStatus: { equals: 'clean' } },
      ],
    }
  }
}