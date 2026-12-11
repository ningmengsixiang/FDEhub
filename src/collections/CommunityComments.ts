import type { CollectionConfig, Where } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canReviewContent, isMember } from '../access/rbac'

export const CommunityComments: CollectionConfig = {
  slug: 'community-comments',
  labels: { singular: '社区评论', plural: '社区评论' },
  admin: {
    useAsTitle: 'id',
    group: '社区管理',
    defaultColumns: ['post', 'member', 'status', 'createdAt'],
    description: '评论默认进入待审核状态，经运营审核通过后才会公开展示。',
  },
  access: {
    read: ({ req }) => {
      if (canReviewContent(req.user)) return true
      const clauses: Where[] = [{ status: { equals: 'approved' } }]
      if (isMember(req.user)) {
        clauses.push({ and: [
          { member: { equals: req.user?.id } },
          { status: { equals: 'pending' } },
        ] })
      }
      return { or: clauses }
    },
    create: () => false,
    update: ({ req }) => canReviewContent(req.user),
    delete: ({ req }) => {
      if (canReviewContent(req.user)) return true
      if (isMember(req.user)) {
        const ownPending: Where = {
          and: [
            { member: { equals: req.user?.id } },
            { status: { equals: 'pending' } },
          ],
        }
        return ownPending
      }
      return false
    },
  },
  fields: [
    { name: 'post', label: '所属帖子', type: 'relationship', relationTo: 'community-posts', required: true, index: true, access: { update: ({ req }) => canReviewContent(req.user) } },
    { name: 'member', label: '评论会员', type: 'relationship', relationTo: 'members', required: true, index: true, access: { update: ({ req }) => canReviewContent(req.user) }, admin: { position: 'sidebar' } },
    { name: 'body', label: '评论内容', type: 'textarea', required: true, maxLength: 2000 },
    {
      name: 'status',
      label: '审核状态',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: '待审核', value: 'pending' },
        { label: '已通过', value: 'approved' },
        { label: '未通过', value: 'rejected' },
        { label: '已隐藏', value: 'hidden' },
      ],
      access: { create: () => false, update: ({ req }) => canReviewContent(req.user) },
      admin: { position: 'sidebar' },
    },
    {
      name: 'moderationNote',
      label: '审核意见',
      type: 'textarea',
      maxLength: 1000,
      access: {
        create: ({ req }) => canReviewContent(req.user),
        read: ({ req }) => canReviewContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
    },
    { name: 'publishedAt', label: '公开时间', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, admin: { position: 'sidebar' } },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [({ data, operation, req }) => {
      if (operation === 'create' && isMember(req.user)) {
        data.member = req.user?.id
        data.status = 'pending'
      }
      if (data.status === 'approved' && !data.publishedAt) data.publishedAt = new Date().toISOString()
      return data
    }],
  },
  timestamps: true,
}
