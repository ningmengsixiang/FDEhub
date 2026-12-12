import type { CollectionConfig, Where } from 'payload'
import { canReviewContent, isMember } from '../access/rbac'

export const CommunityPostLikes: CollectionConfig = {
  slug: 'community-post-likes',
  labels: { singular: '社区点赞', plural: '社区点赞' },
  admin: {
    useAsTitle: 'id',
    group: '社区管理',
    defaultColumns: ['member', 'post', 'createdAt'],
    description: '会员点赞关系由社区接口维护，不通过后台或客户端直接创建。',
  },
  access: {
    read: ({ req }) => {
      if (canReviewContent(req.user)) return true
      if (isMember(req.user)) {
        const own: Where = { member: { equals: req.user?.id } }
        return own
      }
      return false
    },
    create: () => false,
    update: () => false,
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'member', label: '点赞会员', type: 'relationship', relationTo: 'members', required: true, index: true, access: { update: () => false }, admin: { readOnly: true } },
    { name: 'post', label: '社区帖子', type: 'relationship', relationTo: 'community-posts', required: true, index: true, access: { update: () => false } },
  ],
  timestamps: true,
}
