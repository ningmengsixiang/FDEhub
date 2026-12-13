import type { CollectionConfig } from 'payload'
import { canAuthorContent, canReviewContent } from '../access/rbac'
import { validateCourseSection } from './hooks/courseSectionPublishing'

export const CourseSections: CollectionConfig = {
  slug: 'course-sections',
  labels: { singular: '课程章节', plural: '课程章节' },
  admin: { useAsTitle: 'title', group: '学习中心', defaultColumns: ['title', 'course', 'sortOrder', 'status'] },
  access: {
    read: ({ req }) => canReviewContent(req.user) ? true : { status: { equals: 'published' } },
    create: ({ req }) => canAuthorContent(req.user),
    update: ({ req }) => canAuthorContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'course', label: '所属课程', type: 'relationship', relationTo: 'courses', required: true, index: true },
    { name: 'title', label: '章节名称', type: 'text', required: true, maxLength: 160 },
    { name: 'description', label: '章节说明', type: 'textarea', maxLength: 600 },
    { name: 'sortOrder', label: '排序', type: 'number', defaultValue: 0 },
    { name: 'status', label: '状态', type: 'select', defaultValue: 'draft', options: [{ label: '草稿', value: 'draft' }, { label: '已发布', value: 'published' }] },
  ],
  hooks: { beforeChange: [validateCourseSection] },
  timestamps: true,
}
