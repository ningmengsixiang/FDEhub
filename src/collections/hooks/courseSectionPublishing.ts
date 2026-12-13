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

export const validateCourseSection: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  if (data.status !== 'published') return data
  if (!canReviewContent(req.user)) throw new Error('只有编辑、审核或发布人员可以发布章节。')
  const courseID = relationID(data.course ?? originalDoc?.course)
  if (!courseID) throw new Error('章节发布失败：请先选择所属课程。')
  const course = await req.payload.findByID({ collection: 'courses', id: courseID, depth: 0, overrideAccess: true })
  if (!course) throw new Error('章节发布失败：所属课程不存在。')
  return data
}
