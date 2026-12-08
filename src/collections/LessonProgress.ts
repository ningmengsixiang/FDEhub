import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canReviewContent, isMember } from '../access/rbac'

export const LessonProgress: CollectionConfig = {
  slug: 'lesson-progress',
  labels: { singular: '课时学习进度', plural: '学习进度' },
  admin: {
    useAsTitle: 'id',
    group: '课程管理',
    defaultColumns: ['member', 'course', 'lesson', 'progressPercent', 'lastViewedAt'],
  },
  access: {
    read: ({ req }) => canReviewContent(req.user) ? true : isMember(req.user) ? { member: { equals: req.user?.id } } : false,
    create: () => false, // Progress writes must pass the enrollment and lesson checks in the API.
    update: ({ req }) => canReviewContent(req.user) ? true : isMember(req.user) ? { member: { equals: req.user?.id } } : false,
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'member', label: '学习会员', type: 'relationship', relationTo: 'members', required: true, index: true, access: { update: () => false } },
    { name: 'course', label: '课程', type: 'relationship', relationTo: 'courses', required: true, index: true, access: { update: () => false } },
    { name: 'lesson', label: '课时', type: 'relationship', relationTo: 'lessons', required: true, index: true, access: { update: () => false } },
    { name: 'positionSeconds', label: '播放位置（秒）', type: 'number', min: 0, required: true, defaultValue: 0 },
    { name: 'durationSeconds', label: '课时长度（秒）', type: 'number', min: 0, required: true, defaultValue: 0, access: { create: () => false, update: () => false }, admin: { readOnly: true } },
    { name: 'progressPercent', label: '完成百分比', type: 'number', min: 0, max: 100, required: true, defaultValue: 0, access: { create: () => false, update: () => false }, admin: { readOnly: true } },
    { name: 'completedAt', label: '完成时间', type: 'date', access: { create: () => false, update: () => false }, admin: { readOnly: true } },
    { name: 'lastViewedAt', label: '最近学习时间', type: 'date', access: { create: () => false, update: () => false }, admin: { readOnly: true } },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [({ data, operation, originalDoc, req }) => {
      if (operation === 'create' && req.user?.collection === 'members') data.member = req.user.id
      if (req.user?.collection === 'members') {
        data.lastViewedAt = new Date().toISOString()
        const duration = Number(data.durationSeconds ?? originalDoc?.durationSeconds ?? 0)
        const rawPosition = Number(data.positionSeconds ?? originalDoc?.positionSeconds ?? 0)
        const position = duration > 0 ? Math.min(rawPosition, duration) : rawPosition
        data.positionSeconds = position
        data.progressPercent = duration > 0 ? Math.min(100, Math.round(position / duration * 10000) / 100) : 0
        if (data.progressPercent >= 90) data.completedAt = data.completedAt || new Date().toISOString()
      }
      return data
    }],
  },
  timestamps: true,
}
