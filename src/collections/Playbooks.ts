import type { CollectionConfig, Where } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canAuthorContent, canReviewContent, hasStaffRole } from '../access/rbac'

const publicWhere = (): Where => ({
  and: [
    { _status: { equals: 'published' } },
    { editorialStatus: { equals: 'published' } },
    { publishedAt: { less_than_equal: new Date().toISOString() } },
  ],
})

export const Playbooks: CollectionConfig = {
  slug: 'playbooks',
  labels: { singular: '工程实践指南', plural: '工程实践指南' },
  admin: {
    useAsTitle: 'title',
    group: '内容管理',
    defaultColumns: ['title', 'versionLabel', 'editorialStatus', 'updatedAt'],
  },
  access: {
    read: ({ req }) =>
      canReviewContent(req.user)
        ? true
        : hasStaffRole(req.user, ['author'])
          ? { author: { equals: req.user?.id } }
          : publicWhere(),
    create: ({ req }) => canAuthorContent(req.user),
    update: ({ req }) =>
      canReviewContent(req.user)
        ? true
        : hasStaffRole(req.user, ['author'])
          ? { author: { equals: req.user?.id } }
          : false,
    delete: ({ req }) => hasStaffRole(req.user, ['super-admin', 'admin']),
    readVersions: ({ req }) => canReviewContent(req.user),
  },
  versions: { drafts: true, maxPerDoc: 30 },
  fields: [
    { name: 'title', label: '标题', type: 'text', required: true, maxLength: 160 },
    { name: 'slug', label: '访问标识', type: 'text', required: true, unique: true, index: true },
    { name: 'summary', label: '内容摘要', type: 'textarea', required: true, maxLength: 500 },
    { name: 'scope', label: '适用范围', type: 'textarea', required: true, maxLength: 1000 },
    { name: 'prerequisites', label: '前置条件', type: 'array', fields: [{ name: 'item', label: '清单项', type: 'text', required: true }] },
    {
      name: 'steps', label: '实施步骤',
      type: 'array',
      minRows: 1,
      fields: [
        { name: 'heading', label: '步骤标题', type: 'text', required: true },
        { name: 'body', label: '步骤说明', type: 'richText', required: true },
        { name: 'verification', label: '验证方式', type: 'textarea' },
      ],
    },
    { name: 'risks', label: '风险与注意事项', type: 'array', fields: [{ name: 'description', label: '风险描述', type: 'textarea', required: true }] },
    { name: 'versionLabel', label: '版本号', type: 'text', defaultValue: '1.0' },
    { name: 'reviewedAt', label: '审核时间', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'editorialStatus', label: '内容审核状态', type: 'select', defaultValue: 'draft', options: [
      { label: '草稿', value: 'draft' }, { label: '审核中', value: 'in_review' },
      { label: '审核通过', value: 'approved' }, { label: '已发布', value: 'published' },
      { label: '已归档', value: 'archived' },
    ], access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'publishedAt', label: '发布时间', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'author', label: '作者', type: 'relationship', relationTo: 'users', required: true, access: { create: ({ req }) => canAuthorContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [({ data, operation, req }) => {
      if (operation === 'create' && req.user?.collection === 'users') data.author = req.user.id
      if (data.editorialStatus === 'published' && !data.publishedAt) data.publishedAt = new Date().toISOString()
      return data
    }],
  },
  timestamps: true,
}
