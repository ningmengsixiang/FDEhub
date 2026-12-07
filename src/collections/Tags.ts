import type { CollectionConfig } from 'payload'
import { canReviewContent } from '../access/rbac'

export const Tags: CollectionConfig = {
  slug: 'tags',
  labels: { singular: '内容标签', plural: '内容标签' },
  admin: {
    useAsTitle: 'name',
    group: '内容管理',
    defaultColumns: ['name', 'slug', 'updatedAt'],
  },
  access: {
    read: () => true,
    create: ({ req }) => canReviewContent(req.user),
    update: ({ req }) => canReviewContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'name', label: '标签名称', type: 'text', required: true, unique: true },
    { name: 'slug', label: '访问标识', type: 'text', required: true, unique: true, index: true },
  ],
  timestamps: true,
}
