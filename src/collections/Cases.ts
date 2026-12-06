import type { CollectionConfig, Where } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canAuthorContent, canReviewContent, hasStaffRole } from '../access/rbac'

const publicWhere = (): Where => ({
  and: [
    { _status: { equals: 'published' } },
    { editorialStatus: { equals: 'published' } },
    { publishedAt: { less_than_equal: new Date().toISOString() } },
    {
      or: [
        { caseKind: { not_equals: 'real_authorized' } },
        {
          and: [
            { authorizationStatus: { equals: 'authorized' } },
            { redactionStatus: { equals: 'complete' } },
          ],
        },
      ],
    },
  ],
})

export const Cases: CollectionConfig = {
  slug: 'cases',
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'caseKind', 'authorizationStatus', 'editorialStatus'],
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
    { name: 'caseKind', type: 'select', required: true, options: [
      { label: 'Simulated', value: 'simulated' },
      { label: 'Reference analysis', value: 'reference_analysis' },
      { label: 'Authorized real case', value: 'real_authorized' },
    ] },
    { name: 'industry', type: 'text', required: true },
    { name: 'problem', type: 'richText', required: true },
    { name: 'solution', type: 'richText', required: true },
    { name: 'implementation', type: 'richText', required: true },
    { name: 'outcomes', type: 'array', fields: [
      { name: 'metric', type: 'text', required: true },
      { name: 'value', type: 'text', required: true },
      { name: 'method', type: 'textarea' },
    ] },
    { name: 'authorizationStatus', type: 'select', defaultValue: 'not_granted', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, options: [
      { label: 'Not granted', value: 'not_granted' },
      { label: 'Requested', value: 'requested' },
      { label: 'Authorized', value: 'authorized' },
    ] },
    { name: 'authorizationNote', type: 'textarea', maxLength: 1000, access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'redactionStatus', type: 'select', defaultValue: 'pending', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, options: [
      { label: 'Pending', value: 'pending' },
      { label: 'Complete', value: 'complete' },
    ] },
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
    beforeChange: [
      ({ data, operation, req, originalDoc }) => {
        if (operation === 'create' && req.user?.collection === 'users') data.author = req.user.id
        const caseKind = data.caseKind ?? originalDoc?.caseKind
        const editorialStatus = data.editorialStatus ?? originalDoc?.editorialStatus
        const authorizationStatus = data.authorizationStatus ?? originalDoc?.authorizationStatus
        const redactionStatus = data.redactionStatus ?? originalDoc?.redactionStatus
        if (caseKind === 'real_authorized' && editorialStatus === 'published') {
          if (authorizationStatus !== 'authorized' || redactionStatus !== 'complete') {
            throw new Error('A real case cannot be published without authorization and completed redaction.')
          }
        }
        if (editorialStatus === 'published' && !(data.publishedAt ?? originalDoc?.publishedAt)) {
          data.publishedAt = new Date().toISOString()
        }
        return data
      },
    ],
  },
  timestamps: true,
}
