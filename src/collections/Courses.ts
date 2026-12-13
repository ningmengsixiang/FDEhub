import type { CollectionConfig } from 'payload'
import { canAuthorContent, canReviewContent } from '../access/rbac'
import { validateCoursePublishing } from './hooks/coursePublishing'

export const Courses: CollectionConfig = {
  slug: 'courses',
  labels: { singular: '课程', plural: '课程管理' },
  admin: { useAsTitle: 'title', group: '学习中心', defaultColumns: ['title', 'level', 'status', 'publishedAt'] },
  access: {
    read: ({ req }) => canReviewContent(req.user) ? true : { status: { equals: 'published' } },
    create: ({ req }) => canAuthorContent(req.user),
    update: ({ req }) => canAuthorContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'title', label: '课程名称', type: 'text', required: true, maxLength: 160 },
    { name: 'slug', label: '课程标识', type: 'text', required: true, unique: true, index: true },
    { name: 'summary', label: '课程简介', type: 'textarea', required: true, maxLength: 1000 },
    { name: 'level', label: '难度', type: 'select', defaultValue: 'beginner', options: [{ label: '入门', value: 'beginner' }, { label: '进阶', value: 'intermediate' }, { label: '高级', value: 'advanced' }] },
    { name: 'instructorName', label: '讲师', type: 'text', maxLength: 120 },
    { name: 'durationMinutes', label: '预计学习时长（分钟）', type: 'number', min: 0 },
    { name: 'coverImage', label: '课程封面', type: 'relationship', relationTo: 'media' },
    { name: 'priceType', label: '价格类型', type: 'select', defaultValue: 'free', options: [{ label: '免费', value: 'free' }], admin: { readOnly: true } },
    { name: 'status', label: '发布状态', type: 'select', defaultValue: 'draft', options: [{ label: '草稿', value: 'draft' }, { label: '已发布', value: 'published' }] },
    { name: 'publishedAt', label: '发布时间', type: 'date' },
  ],
  hooks: { beforeChange: [validateCoursePublishing] },
  timestamps: true,
}
