import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { isAdmin } from '../access/rbac'

export const Inquiries: CollectionConfig = {
  slug: 'inquiries',
  admin: {
    useAsTitle: 'inquiryNo',
    group: 'Operations',
    defaultColumns: ['inquiryNo', 'serviceType', 'status', 'contactEmail', 'createdAt'],
    description: 'Private consultation leads. Created through the validated public inquiry endpoint.',
  },
  access: {
    read: ({ req }) => isAdmin(req.user),
    create: () => false,
    update: ({ req }) => isAdmin(req.user),
    delete: ({ req }) => req.user?.collection === 'users' && req.user?.role === 'super-admin',
  },
  fields: [
    { name: 'inquiryNo', type: 'text', required: true, unique: true, index: true },
    {
      name: 'serviceType',
      type: 'select',
      required: true,
      options: [
        { label: 'Career development', value: 'career' },
        { label: 'Architecture review', value: 'architecture' },
        { label: 'AI Agent deployment', value: 'ai_deployment' },
        { label: 'Enterprise AI implementation', value: 'enterprise_ai' },
        { label: 'Other', value: 'other' },
      ],
    },
    { name: 'description', type: 'textarea', required: true, maxLength: 5000 },
    { name: 'contactEmail', type: 'email' },
    { name: 'contactPhone', type: 'text', maxLength: 40 },
    { name: 'displayName', type: 'text', maxLength: 100 },
    { name: 'company', type: 'text', maxLength: 160 },
    { name: 'industry', type: 'text', maxLength: 120 },
    { name: 'consentAt', type: 'date', required: true },
    { name: 'consentTextVersion', type: 'text', defaultValue: 'v1.0' },
    { name: 'source', type: 'text', defaultValue: 'website' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Need more information', value: 'need_info' },
        { label: 'Evaluating', value: 'evaluating' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Closed', value: 'closed' },
        { label: 'Spam', value: 'spam' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'assignedTo', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar' } },
    { name: 'closedAt', type: 'date', admin: { position: 'sidebar' } },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [
      ({ data, operation }) => {
        if (operation === 'create' && !data.inquiryNo) {
          const year = new Date().getUTCFullYear()
          data.inquiryNo = `FDE-${year}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
          data.status = 'new'
        }
        return data
      },
    ],
  },
  timestamps: true,
}
