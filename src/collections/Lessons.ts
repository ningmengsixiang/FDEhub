import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canReviewContent } from '../access/rbac'

export const Lessons: CollectionConfig = {
  slug: 'lessons',
  labels: { singular: '课程课时', plural: '课时管理' },
  admin: {
    useAsTitle: 'title',
    group: '课程管理',
    defaultColumns: ['title', 'course', 'section', 'lessonType', 'status', 'sortOrder'],
  },
  access: {
    read: ({ req }) => canReviewContent(req.user),
    create: ({ req }) => canReviewContent(req.user),
    update: ({ req }) => canReviewContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'course', label: '所属课程', type: 'relationship', relationTo: 'courses', required: true, index: true },
    { name: 'section', label: '所属章节', type: 'relationship', relationTo: 'course-sections', required: true, index: true },
    { name: 'title', label: '课时名称', type: 'text', required: true, maxLength: 160 },
    { name: 'summary', label: '课时简介', type: 'textarea', maxLength: 500 },
    {
      name: 'lessonType', label: '课时类型', type: 'select', required: true,
      options: [
        { label: '视频', value: 'video' },
        { label: '图文', value: 'article' },
        { label: '外部课程链接', value: 'external' },
      ],
    },
    { name: 'videoAsset', label: '视频文件', type: 'upload', relationTo: 'media' },
    { name: 'articleBody', label: '图文正文', type: 'richText' },
    { name: 'externalUrl', label: '外部课程地址', type: 'text', maxLength: 2048 },
    { name: 'durationSeconds', label: '课时长度（秒）', type: 'number', min: 0, max: 864000 },
    { name: 'sortOrder', label: '排序值', type: 'number', required: true, defaultValue: 0, index: true },
    { name: 'isPreview', label: '允许未加入课程预览', type: 'checkbox', defaultValue: false },
    {
      name: 'status', label: '课时状态', type: 'select', defaultValue: 'draft',
      options: [
        { label: '草稿', value: 'draft' },
        { label: '已发布', value: 'published' },
        { label: '已下线', value: 'offline' },
      ],
      access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) },
      admin: { position: 'sidebar' },
    },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [async ({ data, originalDoc, req }) => {
      const courseValue = data.course ?? originalDoc?.course
      const sectionValue = data.section ?? originalDoc?.section
      const courseId = typeof courseValue === 'object' && courseValue ? courseValue.id : courseValue
      const sectionId = typeof sectionValue === 'object' && sectionValue ? sectionValue.id : sectionValue
      if (courseId == null || sectionId == null) throw new Error('课时必须关联课程和章节。')
      const section = await req.payload.findByID({ collection: 'course-sections', id: sectionId, overrideAccess: true }).catch(() => null)
      const sectionCourse = section && typeof section.course === 'object' ? section.course.id : section?.course
      if (!section || String(sectionCourse) !== String(courseId)) throw new Error('所选章节不属于当前课程。')

      const lessonType = data.lessonType ?? originalDoc?.lessonType
      const videoAsset = data.videoAsset ?? originalDoc?.videoAsset
      const articleBody = data.articleBody ?? originalDoc?.articleBody
      const externalUrl = data.externalUrl ?? originalDoc?.externalUrl
      if (lessonType === 'video') {
        if (!videoAsset) throw new Error('视频课时必须上传视频文件。')
        const duration = Number(data.durationSeconds ?? originalDoc?.durationSeconds ?? 0)
        if (!Number.isFinite(duration) || duration <= 0) throw new Error('视频课时必须填写大于 0 的课时长度，才能计算学习进度。')
        data.articleBody = null
        data.externalUrl = null
      } else if (lessonType === 'article') {
        if (!articleBody) throw new Error('图文课时必须填写正文内容。')
        data.videoAsset = null
        data.externalUrl = null
      } else if (lessonType === 'external') {
        if (!externalUrl) throw new Error('外部课程课时必须填写链接。')
        let parsed: URL
        try { parsed = new URL(String(externalUrl)) } catch { throw new Error('外部课程链接格式不正确。') }
        if (parsed.protocol !== 'https:') throw new Error('外部课程链接必须使用 HTTPS。')
        data.videoAsset = null
        data.articleBody = null
      }
      return data
    }],
  },
  timestamps: true,
}
