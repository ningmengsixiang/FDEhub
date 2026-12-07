import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canAuthorContent, isAdmin, isSuperAdmin } from '../access/rbac'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: '后台用户', plural: '后台用户' },
  auth: {
    tokenExpiration: 60 * 60 * 2,
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    useSessions: true,
  },
  admin: {
    useAsTitle: 'email',
    group: '系统管理',
    defaultColumns: ['email', 'displayName', 'role', 'updatedAt'],
  },
  access: {
    admin: async ({ req }) => {
      if (canAuthorContent(req.user)) return true
      const result = await req.payload.count({
        collection: 'users',
        overrideAccess: true,
      })
      return result.totalDocs === 0
    },
    create: async ({ req }) => {
      if (isAdmin(req.user)) return true
      const result = await req.payload.count({
        collection: 'users',
        overrideAccess: true,
      })
      return result.totalDocs === 0
    },
    read: ({ req }) =>
      req.user?.collection === 'users'
        ? isAdmin(req.user)
          ? true
          : { id: { equals: req.user.id } }
        : false,
    update: ({ req }) =>
      req.user?.collection === 'users'
        ? isAdmin(req.user)
          ? true
          : { id: { equals: req.user.id } }
        : false,
    delete: ({ req }) => isSuperAdmin(req.user),
    unlock: ({ req }) => isAdmin(req.user),
  },
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation === 'create') {
          const result = await req.payload.count({
            collection: 'users',
            overrideAccess: true,
          })
          if (result.totalDocs === 0) {
            data.role = 'super-admin'
          } else if (!isSuperAdmin(req.user)) {
            data.role = 'author'
          }
        }
        if (!isSuperAdmin(req.user) && operation === 'update') {
          delete data.role
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'displayName', label: '显示名称',
      type: 'text',
      required: true,
      label: 'Display name',
    },
    {
      name: 'role', label: '角色',
      type: 'select',
      required: true,
      defaultValue: 'author',
      options: [
        { label: '超级管理员', value: 'super-admin' },
        { label: '管理员', value: 'admin' },
        { label: '编辑人员', value: 'editor' },
        { label: '审核人员', value: 'reviewer' },
        { label: '发布人员', value: 'publisher' },
        { label: '作者', value: 'author' },
      ],
      access: {
        create: async ({ req }) => {
          if (isSuperAdmin(req.user)) return true
          const result = await req.payload.count({ collection: 'users', overrideAccess: true })
          return result.totalDocs === 0
        },
        update: ({ req }) => isSuperAdmin(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'jobTitle', label: '职业 / 岗位',
      type: 'text',
      label: 'Job title',
    },
  ],
  timestamps: true,
}
