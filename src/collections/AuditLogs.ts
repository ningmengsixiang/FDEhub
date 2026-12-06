import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access/rbac'

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  admin: {
    useAsTitle: 'action',
    group: 'Security',
    defaultColumns: ['action', 'entityType', 'entityID', 'actor', 'createdAt'],
  },
  access: {
    read: ({ req }) => isAdmin(req.user),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'actor', type: 'relationship', relationTo: 'users' },
    { name: 'actorCollection', type: 'text' },
    { name: 'actorID', type: 'text', index: true },
    { name: 'action', type: 'text', required: true },
    { name: 'entityType', type: 'text', required: true },
    { name: 'entityID', type: 'text' },
    { name: 'requestID', type: 'text', index: true },
    { name: 'metadataRedacted', type: 'json' },
  ],
  timestamps: true,
}
