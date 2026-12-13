import type { CollectionConfig } from 'payload'
import { isAdmin, isMember } from '../access/rbac'

export const LessonProgress: CollectionConfig = {
  slug: 'lesson-progress',
  labels: { singular: '课时学习进度', plural: '课时学习进度' },
  admin: { useAsTitle: 'id', group: '学习中心', defaultColumns: ['member', 'course', 'lesson', 'progressPercent', 'lastViewedAt'] },
  access: {
    read: ({ req }) => isAdmin(req.user) ? true : isMember(req.user) ? { member: { equals: req.user?.id } } : false,
    create: ({ req }) => isMember(req.user),
    update: ({ req }) => isAdmin(req.user) ? true : isMember(req.user) ? { member: { equals: req.user?.id } } : false,
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'member', label: '会员', type: 'relationship', relationTo: 'members', required: true, index: true, access: { update: ({ req }) => isAdmin(req.user) } },
    { name: 'course', label: '课程', type: 'relationship', relationTo: 'courses', required: true, index: true, access: { update: ({ req }) => isAdmin(req.user) } },
    { name: 'lesson', label: '课时', type: 'relationship', relationTo: 'course-lessons', required: true, index: true, access: { update: ({ req }) => isAdmin(req.user) } },
    { name: 'progressPercent', label: '完成百分比', type: 'number', min: 0, max: 100, defaultValue: 0 },
    { name: 'completedAt', label: '完成时间', type: 'date' },
    { name: 'lastViewedAt', label: '最近学习时间', type: 'date' },
  ],
  timestamps: true,
}
