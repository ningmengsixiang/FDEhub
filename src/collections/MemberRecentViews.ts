import type { CollectionConfig } from 'payload'
import { canReviewContent, isMember } from '../access/rbac'
import { MEMBER_CONTENT_TYPES } from '../server/member-content-types'

export const MemberRecentViews: CollectionConfig = {
  slug: 'member-recent-views',
  labels: { singular: '会员最近浏览', plural: '会员最近浏览' },
  admin: {
    useAsTitle: 'title',
    group: '社区管理',
    defaultColumns: ['member', 'targetType', 'title', 'viewedAt'],
  },
  access: {
    read: ({ req }) => canReviewContent(req.user)
      ? true
      : isMember(req.user)
        ? { member: { equals: req.user?.id } }
        : false,
    create: () => false,
    update: () => false,
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'member', label: '会员', type: 'relationship', relationTo: 'members', required: true, index: true, access: { update: () => false }, admin: { readOnly: true } },
    {
      name: 'targetType',
      label: '内容类型',
      type: 'select',
      required: true,
      options: MEMBER_CONTENT_TYPES.map((value) => ({ label: value, value })),
      access: { update: () => false },
    },
    { name: 'targetId', label: '内容 ID', type: 'text', required: true, maxLength: 120, index: true, access: { update: () => false } },
    { name: 'targetSlug', label: '内容标识', type: 'text', maxLength: 180, access: { update: () => false } },
    { name: 'title', label: '标题快照', type: 'text', required: true, maxLength: 160, access: { update: () => false } },
    { name: 'summary', label: '摘要快照', type: 'textarea', maxLength: 500, access: { update: () => false } },
    { name: 'viewedAt', label: '最近浏览时间', type: 'date', required: true, access: { update: () => false }, admin: { readOnly: true } },
  ],
  timestamps: true,
}
