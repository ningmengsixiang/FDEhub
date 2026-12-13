import type { CollectionBeforeChangeHook } from 'payload'

function relationID(value: unknown): string | number | null {
  if (typeof value === 'string' || typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id
    return typeof id === 'string' || typeof id === 'number' ? id : null
  }
  return null
}

function validHttpURL(value: unknown): boolean {
  if (typeof value !== 'string' || !value.trim()) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

export const validateCourseLesson: CollectionBeforeChangeHook = async ({ data, req }) => {
  if (data.status !== 'published') return data
  const courseID = relationID(data.course)
  const sectionID = relationID(data.section)
  if (!courseID || !sectionID) throw new Error('课时发布失败：必须选择所属课程和章节。')

  const section = await req.payload.findByID({ collection: 'course-sections', id: sectionID, depth: 0, overrideAccess: true })
  if (String(relationID(section.course)) !== String(courseID)) {
    throw new Error('课时发布失败：所选章节不属于当前课程。')
  }
  if (section.status !== 'published') throw new Error('课时发布失败：请先发布所属章节。')

  if (data.lessonType === 'video' && !validHttpURL(data.videoUrl)) {
    throw new Error('视频课时发布失败：请填写有效的 HTTP/HTTPS 视频地址。')
  }
  if (data.lessonType === 'external' && !validHttpURL(data.externalUrl)) {
    throw new Error('外部课程发布失败：请填写有效的 HTTP/HTTPS 地址。')
  }
  if (data.lessonType === 'article' && !data.content) {
    throw new Error('图文课时发布失败：请先填写图文正文。')
  }
  return data
}
