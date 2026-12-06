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
  admin: {
    useAsTitle: 'title',
    group: 'Content',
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
    { name: 'title', type: 'text', required: true, maxLength: 160 },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'summary', type: 'textarea', required: true, maxLength: 500 },
    { name: 'scope', type: 'textarea', required: true, maxLength: 1000 },
    { name: 'prerequisites', type: 'array', fields: [{ name: 'item', type: 'text', required: true }] },
    {
      name: 'steps',
      type: 'array',
      minRows: 1,
      fields: [
        { name: 'heading', type: 'text', required: true },
        { name: 'body', type: 'richText', required: true },
        { name: 'verification', type: 'textarea' },
      ],
    },
    { name: 'risks', type: 'array', fields: [{ name: 'description', type: 'textarea', required: true }] },
    { name: 'versionLabel', type: 'text', defaultValue: '1.0' },
    { name: 'reviewedAt', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'editorialStatus', type: 'select', defaultValue: 'draft', options: [
      { label: 'Draft', value: 'draft' }, { label: 'In review', value: 'in_review' },
      { label: 'Approved', value: 'approved' }, { label: 'Published', value: 'published' },
      { label: 'Archived', value: 'archived' },
    ], access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'publishedAt', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'author', type: 'relationship', relationTo: 'users', required: true, access: { create: ({ req }) => canAuthorContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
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
