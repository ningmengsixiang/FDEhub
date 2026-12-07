import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { isAdmin } from '../access/rbac'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  labels: { singular: '邮件订阅用户', plural: '邮件订阅用户' },
  admin: {
    useAsTitle: 'email',
    group: '运营管理',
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
    { name: 'email', label: '邮箱', type: 'email', required: true, unique: true, index: true },
    { name: 'status', label: '订阅状态', type: 'select', defaultValue: 'pending', options: [
      { label: '待确认', value: 'pending' }, { label: '订阅中', value: 'active' },
      { label: '已退订', value: 'unsubscribed' }, { label: '邮件退信', value: 'bounced' },
    ] },
    { name: 'confirmationTokenHash', label: '订阅确认令牌摘要', type: 'text', access: { read: () => false } },
    { name: 'confirmationTokenExpiresAt', label: '订阅确认有效期', type: 'date', access: { read: () => false } },
    { name: 'unsubscribeTokenHash', label: '退订令牌摘要', type: 'text', access: { read: () => false } },
    { name: 'unsubscribeTokenExpiresAt', label: '退订令牌有效期', type: 'date', access: { read: () => false } },
    { name: 'confirmedAt', label: '确认订阅时间', type: 'date' },
    { name: 'unsubscribedAt', label: '退订时间', type: 'date' },
    { name: 'consentTextVersion', label: '授权文本版本', type: 'text', required: true },
    { name: 'consentAt', label: '授权时间', type: 'date', required: true },
  ],
  timestamps: true,
}
