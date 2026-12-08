import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canAuthorContent, canReviewContent } from '../access/rbac'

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
    create: ({ req }) => canAuthorContent(req.user),
    update: ({ req }) => canAuthorContent(req.user),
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
    beforeChange: [({ data }) => {
      if (data.lessonType === 'video') {
        data.articleBody = null
        data.externalUrl = null
      } else if (data.lessonType === 'article') {
        data.videoAsset = null
        data.externalUrl = null
      } else if (data.lessonType === 'external') {
        data.videoAsset = null
        data.articleBody = null
      }
      return data
    }],
  },
  timestamps: true,
}
