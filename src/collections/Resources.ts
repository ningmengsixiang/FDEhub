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

export const Resources: CollectionConfig = {
  slug: 'resources',
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'resourceKind', 'licenseStatus', 'maintenanceStatus', 'editorialStatus'],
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
    { name: 'resourceKind', type: 'select', required: true, options: [
      { label: 'Template', value: 'template' }, { label: 'Tool', value: 'tool' },
      { label: 'Skill', value: 'skill' }, { label: 'Checklist', value: 'checklist' },
      { label: 'Documentation', value: 'documentation' },
    ] },
    { name: 'sourceUrl', type: 'text' },
    { name: 'file', type: 'upload', relationTo: 'media' },
    { name: 'versionLabel', type: 'text' },
    { name: 'licenseName', type: 'text' },
    { name: 'licenseUrl', type: 'text' },
    { name: 'licenseStatus', type: 'select', defaultValue: 'unverified', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, options: [
      { label: 'Unverified', value: 'unverified' },
      { label: 'Approved', value: 'approved' },
      { label: 'Restricted', value: 'restricted' },
    ] },
    { name: 'maintenanceStatus', type: 'select', defaultValue: 'unverified', options: [
      { label: 'Maintained', value: 'maintained' },
      { label: 'Limited support', value: 'limited_support' },
      { label: 'Deprecated', value: 'deprecated' },
      { label: 'Unverified', value: 'unverified' },
    ] },
    { name: 'securityReviewedAt', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'downloadable', type: 'checkbox', defaultValue: false, access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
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
    beforeChange: [({ data, operation, req, originalDoc }) => {
      if (operation === 'create' && req.user?.collection === 'users') data.author = req.user.id
      const downloadable = data.downloadable ?? originalDoc?.downloadable
      const licenseStatus = data.licenseStatus ?? originalDoc?.licenseStatus
      const securityReviewedAt = data.securityReviewedAt ?? originalDoc?.securityReviewedAt
      if (downloadable && (licenseStatus !== 'approved' || !securityReviewedAt)) {
        throw new Error('Downloadable resources require an approved license and completed security review.')
      }
      const editorialStatus = data.editorialStatus ?? originalDoc?.editorialStatus
      if (editorialStatus === 'published' && !(data.publishedAt ?? originalDoc?.publishedAt)) {
        data.publishedAt = new Date().toISOString()
      }
      return data
    }],
  },
  timestamps: true,
}
