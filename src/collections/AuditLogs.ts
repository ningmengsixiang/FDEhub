import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access/rbac'

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  labels: { singular: '操作审计记录', plural: '操作审计记录' },
  admin: {
    useAsTitle: 'action',
    group: '系统管理',
    defaultColumns: ['action', 'entityType', 'entityID', 'actor', 'createdAt'],
  },
  access: {
    read: ({ req }) => isAdmin(req.user),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'actor', label: '操作人', type: 'relationship', relationTo: 'users' },
    { name: 'actorCollection', label: '操作人类型', type: 'text' },
    { name: 'actorID', label: '操作人编号', type: 'text', index: true },
    { name: 'action', label: '操作类型', type: 'text', required: true },
    { name: 'entityType', label: '数据类型', type: 'text', required: true },
    { name: 'entityID', label: '数据编号', type: 'text' },
    { name: 'requestID', label: '请求编号', type: 'text', index: true },
    { name: 'metadataRedacted', label: '脱敏操作详情', type: 'json' },
  ],
  timestamps: true,
}
