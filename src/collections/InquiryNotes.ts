import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { isAdmin } from '../access/rbac'

export const InquiryNotes: CollectionConfig = {
  slug: 'inquiry-notes',
  labels: { singular: '咨询跟进记录', plural: '咨询跟进记录' },
  admin: {
    useAsTitle: 'note',
    group: '运营管理',
    defaultColumns: ['inquiry', 'createdBy', 'createdAt'],
  },
  access: {
    read: ({ req }) => isAdmin(req.user),
    create: ({ req }) => isAdmin(req.user),
    update: () => false,
    delete: ({ req }) => req.user?.collection === 'users' && req.user?.role === 'super-admin',
  },
  fields: [
    { name: 'inquiry', label: '关联咨询', type: 'relationship', relationTo: 'inquiries', required: true, index: true },
    { name: 'note', label: '跟进记录', type: 'textarea', required: true, maxLength: 5000 },
    { name: 'createdBy', label: '记录人', type: 'relationship', relationTo: 'users', required: true, access: { update: () => false }, admin: { readOnly: true } },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [({ data, operation, req }) => {
      if (operation === 'create') data.createdBy = req.user?.id
      return data
    }],
  },
  timestamps: true,
}
