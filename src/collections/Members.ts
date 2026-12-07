import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { isAdmin, isOwner } from '../access/rbac'

export const Members: CollectionConfig = {
  slug: 'members',
  labels: { singular: '社区会员', plural: '社区会员' },
  auth: {
    verify: true,
    tokenExpiration: 60 * 60 * 24 * 7,
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    useSessions: true,
  },
  admin: {
    useAsTitle: 'displayName',
    group: '社区管理',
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
    { name: 'displayName', label: '显示名称', type: 'text', required: true, maxLength: 80 },
    { name: 'bio', label: '个人简介', type: 'textarea', maxLength: 600 },
    { name: 'jobTitle', label: '职业 / 岗位', type: 'text', maxLength: 120 },
    {
      name: 'focusAreas', label: '关注方向',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'AI Agent 工程', value: 'agent' },
        { label: '企业系统集成', value: 'integration' },
        { label: 'RAG 与数据工程', value: 'rag' },
        { label: '生产工程', value: 'production' },
        { label: 'FDE 职业发展', value: 'career' },
      ],
    },
    {
      name: 'status', label: '账号状态',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: '正常', value: 'active' },
        { label: '已暂停', value: 'suspended' },
      ],
      access: {
        create: () => false,
        update: ({ req }) => isAdmin(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'termsAcceptedAt', label: '接受会员条款时间',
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
