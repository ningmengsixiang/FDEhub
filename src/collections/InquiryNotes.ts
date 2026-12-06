import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { isAdmin } from '../access/rbac'

export const InquiryNotes: CollectionConfig = {
  slug: 'inquiry-notes',
  admin: {
    useAsTitle: 'note',
    group: 'Operations',
    defaultColumns: ['inquiry', 'createdBy', 'createdAt'],
  },
  access: {
    read: ({ req }) => isAdmin(req.user),
    create: ({ req }) => isAdmin(req.user),
    update: () => false,
    delete: ({ req }) => req.user?.collection === 'users' && req.user?.role === 'super-admin',
  },
  fields: [
    { name: 'inquiry', type: 'relationship', relationTo: 'inquiries', required: true, index: true },
    { name: 'note', type: 'textarea', required: true, maxLength: 5000 },
    { name: 'createdBy', type: 'relationship', relationTo: 'users', required: true, access: { update: () => false }, admin: { readOnly: true } },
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
