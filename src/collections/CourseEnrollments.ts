import type { CollectionConfig } from 'payload'
import { isAdmin, isMember } from '../access/rbac'

export const CourseEnrollments: CollectionConfig = {
  slug: 'course-enrollments',
  labels: { singular: '课程报名记录', plural: '课程报名记录' },
  admin: { useAsTitle: 'id', group: '学习中心', defaultColumns: ['member', 'course', 'status', 'enrolledAt'] },
  access: {
    read: ({ req }) => isAdmin(req.user) ? true : isMember(req.user) ? { member: { equals: req.user?.id } } : false,
    create: ({ req }) => isMember(req.user),
    update: ({ req }) => isAdmin(req.user) ? true : isMember(req.user) ? { member: { equals: req.user?.id } } : false,
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'member', label: '会员', type: 'relationship', relationTo: 'members', required: true, index: true, access: { update: ({ req }) => isAdmin(req.user) } },
    { name: 'course', label: '课程', type: 'relationship', relationTo: 'courses', required: true, index: true, access: { update: ({ req }) => isAdmin(req.user) } },
    { name: 'status', label: '学习状态', type: 'select', defaultValue: 'active', options: [{ label: '学习中', value: 'active' }, { label: '已完成', value: 'completed' }] },
    { name: 'enrolledAt', label: '报名时间', type: 'date', defaultValue: () => new Date().toISOString() },
    { name: 'completedAt', label: '完成时间', type: 'date' },
  ],
  timestamps: true,
}
