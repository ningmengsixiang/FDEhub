import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canAuthorContent, canReviewContent } from '../access/rbac'

export const CourseSections: CollectionConfig = {
  slug: 'course-sections',
  labels: { singular: '课程章节', plural: '章节编排' },
  admin: {
    useAsTitle: 'title',
    group: '课程管理',
    defaultColumns: ['title', 'course', 'sortOrder', 'updatedAt'],
  },
  access: {
    read: ({ req }) => canReviewContent(req.user),
    create: ({ req }) => canAuthorContent(req.user),
    update: ({ req }) => canAuthorContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'course', label: '所属课程', type: 'relationship', relationTo: 'courses', required: true, index: true },
    { name: 'title', label: '章节名称', type: 'text', required: true, maxLength: 160 },
    { name: 'description', label: '章节说明', type: 'textarea', maxLength: 500 },
    { name: 'sortOrder', label: '排序值', type: 'number', required: true, defaultValue: 0, index: true },
  ],
  hooks: { afterChange: [auditAfterChange] },
  timestamps: true,
}
