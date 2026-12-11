import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canReviewContent, isMember } from '../access/rbac'

export const CommunityReports: CollectionConfig = {
  slug: 'community-reports',
  labels: { singular: '社区举报', plural: '社区举报' },
  admin: {
    useAsTitle: 'id',
    group: '社区管理',
    defaultColumns: ['targetType', 'targetId', 'reason', 'status', 'reporter', 'createdAt'],
    description: '社区举报仅运营审核人员可见。',
  },
  access: {
    read: ({ req }) => canReviewContent(req.user),
    create: () => false,
    update: ({ req }) => canReviewContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'reporter', label: '举报会员', type: 'relationship', relationTo: 'members', required: true, index: true, access: { update: () => false }, admin: { readOnly: true, position: 'sidebar' } },
    {
      name: 'targetType',
      label: '举报对象',
      type: 'select',
      required: true,
      options: [
        { label: '社区帖子', value: 'post' },
        { label: '社区评论', value: 'comment' },
      ],
      access: { update: () => false },
    },
    { name: 'targetId', label: '对象 ID', type: 'text', required: true, maxLength: 120, index: true, access: { update: () => false } },
    {
      name: 'reason',
      label: '举报原因',
      type: 'select',
      required: true,
      options: [
        { label: '垃圾广告', value: 'spam' },
        { label: '骚扰或仇恨内容', value: 'harassment' },
        { label: '隐私或敏感信息', value: 'privacy' },
        { label: '版权或未经授权内容', value: 'copyright' },
        { label: '不实或误导信息', value: 'misinformation' },
        { label: '其他违规内容', value: 'other' },
      ],
      access: { update: () => false },
    },
    { name: 'description', label: '补充说明', type: 'textarea', maxLength: 1000, access: { update: () => false } },
    {
      name: 'status',
      label: '处理状态',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: '待处理', value: 'new' },
        { label: '处理中', value: 'reviewing' },
        { label: '已处理', value: 'resolved' },
        { label: '不予处理', value: 'dismissed' },
      ],
      access: { create: () => false, update: ({ req }) => canReviewContent(req.user) },
      admin: { position: 'sidebar' },
    },
    { name: 'resolutionNote', label: '处理记录', type: 'textarea', maxLength: 1000, access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [({ data, operation, req }) => {
      if (operation === 'create' && isMember(req.user)) {
        data.reporter = req.user?.id
        data.status = 'new'
      }
      return data
    }],
  },
  timestamps: true,
}
