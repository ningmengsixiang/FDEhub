import type { CollectionConfig } from 'payload'
import { canReviewContent } from '../access/rbac'

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: '内容分类', plural: '内容分类' },
  admin: {
    useAsTitle: 'name',
    group: '内容管理',
    defaultColumns: ['name', 'slug', 'contentType', 'updatedAt'],
  },
  access: {
    read: () => true,
    create: ({ req }) => canReviewContent(req.user),
    update: ({ req }) => canReviewContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'name', label: '分类名称', type: 'text', required: true, unique: true },
    { name: 'slug', label: '访问标识', type: 'text', required: true, unique: true, index: true },
    { name: 'description', label: '分类说明', type: 'textarea', maxLength: 400 },
    {
      name: 'contentType', label: '适用内容类型',
      type: 'select',
      hasMany: true,
      options: [
        { label: '知识内容', value: 'content' },
        { label: '工程实践', value: 'playbooks' },
        { label: '交付案例', value: 'cases' },
        { label: '工具资源', value: 'resources' },
      ],
    },
    { name: 'sortOrder', label: '排序', type: 'number', defaultValue: 0 },
    { name: 'isActive', label: '启用状态', type: 'checkbox', defaultValue: true },
  ],
  timestamps: true,
}
