import type { CollectionBeforeChangeHook } from 'payload'
import { canReviewContent } from '../../access/rbac'

function relationID(value: unknown): string | number | null {
  if (typeof value === 'string' || typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id
    return typeof id === 'string' || typeof id === 'number' ? id : null
  }
  return null
}

export const validateCoursePublishing: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  if (data.status !== 'published') return data
  if (!canReviewContent(req.user)) throw new Error('只有编辑、审核或发布人员可以发布课程。')

  const courseID = originalDoc?.id
  if (courseID) {
    const [sections, lessons] = await Promise.all([
      req.payload.find({ collection: 'course-sections', where: { and: [{ course: { equals: courseID } }, { status: { equals: 'published' } }] }, limit: 1, depth: 0, overrideAccess: true }),
      req.payload.find({ collection: 'course-lessons', where: { and: [{ course: { equals: courseID } }, { status: { equals: 'published' } }] }, limit: 1, depth: 0, overrideAccess: true }),
    ])
    if (!sections.totalDocs) throw new Error('课程发布失败：请至少准备一个已发布章节。')
    if (!lessons.totalDocs) throw new Error('课程发布失败：请至少准备一个已发布课时。')
  } else {
    throw new Error('课程发布失败：请先保存课程草稿，再完善章节和课时后发布。')
  }

  const coverID = relationID(data.coverImage ?? originalDoc?.coverImage)
  if (coverID) {
    const cover = await req.payload.findByID({ collection: 'media', id: coverID, depth: 0, overrideAccess: true })
    if (!cover.isPublic || cover.scanStatus !== 'clean') {
      throw new Error('课程发布失败：封面素材必须通过安全检查并设置为公开访问。')
    }
  }

  return {
    ...data,
    priceType: 'free',
    publishedAt: data.publishedAt || originalDoc?.publishedAt || new Date().toISOString(),
  }
}
