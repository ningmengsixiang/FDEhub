import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { isAdmin, isOwner } from '../access/rbac'

export const Members: CollectionConfig = {
  slug: 'members',
  auth: {
    verify: true,
    tokenExpiration: 60 * 60 * 24 * 7,
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    useSessions: true,
  },
  admin: {
    useAsTitle: 'displayName',
    group: 'Community',
    defaultColumns: ['displayName', 'email', 'status', 'createdAt'],
  },
  access: {
    create: () => false, // All registrations must pass through the validated server endpoint.
    read: ({ req }) =>
      isAdmin(req.user)
        ? true
        : req.user?.collection === 'members' && req.user.status === 'active'
          ? { id: { equals: req.user.id } }
          : false,
    update: ({ req }) =>
      isAdmin(req.user)
        ? true
        : req.user?.collection === 'members' && req.user.status === 'active'
          ? { id: { equals: req.user.id } }
          : false,
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'displayName', type: 'text', required: true, maxLength: 80 },
    { name: 'bio', type: 'textarea', maxLength: 600 },
    { name: 'jobTitle', type: 'text', maxLength: 120 },
    {
      name: 'focusAreas',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'AI Agent Engineering', value: 'agent' },
        { label: 'Enterprise Integration', value: 'integration' },
        { label: 'RAG & Data Engineering', value: 'rag' },
        { label: 'Production Engineering', value: 'production' },
        { label: 'FDE Career', value: 'career' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Suspended', value: 'suspended' },
      ],
      access: {
        create: () => false,
        update: ({ req }) => isAdmin(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'termsAcceptedAt',
      type: 'date',
      access: { update: () => false },
      admin: { readOnly: true, position: 'sidebar' },
    },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create') {
          data.status = 'active'
          data.termsAcceptedAt = new Date().toISOString()
        }
        if (req.user?.collection === 'members' && !isOwner(req.user, data.id)) {
          delete data.status
          delete data.termsAcceptedAt
        }
        return data
      },
    ],
  },
  timestamps: true,
}
