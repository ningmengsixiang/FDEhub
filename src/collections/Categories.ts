import type { CollectionConfig } from 'payload'
import { canReviewContent } from '../access/rbac'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: {
    useAsTitle: 'name',
    group: 'Content',
    defaultColumns: ['name', 'slug', 'contentType', 'updatedAt'],
  },
  access: {
    read: () => true,
    create: ({ req }) => canReviewContent(req.user),
    update: ({ req }) => canReviewContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'description', type: 'textarea', maxLength: 400 },
    {
      name: 'contentType',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'Knowledge', value: 'content' },
        { label: 'Playbooks', value: 'playbooks' },
        { label: 'Cases', value: 'cases' },
        { label: 'Resources', value: 'resources' },
      ],
    },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    { name: 'isActive', type: 'checkbox', defaultValue: true },
  ],
  timestamps: true,
}
