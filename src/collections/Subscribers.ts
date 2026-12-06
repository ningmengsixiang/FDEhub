import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { isAdmin } from '../access/rbac'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  admin: {
    useAsTitle: 'email',
    group: 'Operations',
    defaultColumns: ['email', 'status', 'confirmedAt', 'createdAt'],
  },
  access: {
    read: ({ req }) => isAdmin(req.user),
    create: () => false,
    update: ({ req }) => isAdmin(req.user),
    delete: ({ req }) => req.user?.collection === 'users' && req.user?.role === 'super-admin',
  },
  hooks: {
    afterChange: [auditAfterChange],
  },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, index: true },
    { name: 'status', type: 'select', defaultValue: 'pending', options: [
      { label: 'Pending', value: 'pending' }, { label: 'Active', value: 'active' },
      { label: 'Unsubscribed', value: 'unsubscribed' }, { label: 'Bounced', value: 'bounced' },
    ] },
    { name: 'confirmationTokenHash', type: 'text', access: { read: () => false } },
    { name: 'confirmationTokenExpiresAt', type: 'date', access: { read: () => false } },
    { name: 'unsubscribeTokenHash', type: 'text', access: { read: () => false } },
    { name: 'unsubscribeTokenExpiresAt', type: 'date', access: { read: () => false } },
    { name: 'confirmedAt', type: 'date' },
    { name: 'unsubscribedAt', type: 'date' },
    { name: 'consentTextVersion', type: 'text', required: true },
    { name: 'consentAt', type: 'date', required: true },
  ],
  timestamps: true,
}
