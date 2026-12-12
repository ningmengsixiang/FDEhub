import type { CollectionConfig, Where } from 'payload'
import { canReviewContent, isMember } from '../access/rbac'

export const MemberFollows: CollectionConfig = {
  slug: 'member-follows',
  labels: { singular: '会员关注关系', plural: '会员关注关系' },
  admin: {
    useAsTitle: 'id',
    group: '社区管理',
    defaultColumns: ['follower', 'followed', 'createdAt'],
    description: '关注关系由社区业务 API 维护，不允许通过后台或 Collection API 直接创建。',
  },
  access: {
    read: ({ req }) => {
      if (canReviewContent(req.user)) return true
      if (isMember(req.user)) {
        const own: Where = {
          or: [
            { follower: { equals: req.user?.id } },
            { followed: { equals: req.user?.id } },
          ],
        }
        return own
      }
      return false
    },
    create: () => false,
    update: () => false,
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    {
      name: 'follower',
      label: '关注者',
      type: 'relationship',
      relationTo: 'members',
      required: true,
      index: true,
      access: { update: () => false },
      admin: { readOnly: true },
    },
    {
      name: 'followed',
      label: '被关注者',
      type: 'relationship',
      relationTo: 'members',
      required: true,
      index: true,
      access: { update: () => false },
    },
  ],
  timestamps: true,
}
