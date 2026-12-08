import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canReviewContent, isMember, isOwner } from '../access/rbac'

export const CourseEnrollments: CollectionConfig = {
  slug: 'course-enrollments',
  labels: { singular: '课程报名记录', plural: '学习成员' },
  admin: {
    useAsTitle: 'id',
    group: '课程管理',
    defaultColumns: ['member', 'course', 'status', 'enrolledAt', 'completedAt'],
  },
  access: {
    read: ({ req }) => canReviewContent(req.user) ? true : isMember(req.user) ? { member: { equals: req.user?.id } } : false,
    create: () => false, // Enrollment creation is only available through the validated free-enrollment API.
    update: ({ req }) => canReviewContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'member', label: '学习会员', type: 'relationship', relationTo: 'members', required: true, index: true, access: { update: () => false } },
    { name: 'course', label: '课程', type: 'relationship', relationTo: 'courses', required: true, index: true, access: { update: () => false } },
    { name: 'status', label: '学习状态', type: 'select', defaultValue: 'active', options: [{ label: '学习中', value: 'active' }, { label: '已完成', value: 'completed' }] },
    { name: 'enrolledAt', label: '加入时间', type: 'date', required: true, admin: { readOnly: true } },
    { name: 'completedAt', label: '完成时间', type: 'date', admin: { readOnly: true } },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [({ data, operation, req }) => {
      if (operation === 'create') {
        data.member = req.user?.collection === 'members' ? req.user.id : data.member
        data.enrolledAt = new Date().toISOString()
        data.status = 'active'
        data.completedAt = null
      }
      return data
    }],
  },
  timestamps: true,
}
