import type { CollectionConfig, Where } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canAuthorContent, canReviewContent } from '../access/rbac'

export const Media: CollectionConfig = {
  slug: 'media',
  upload: {
    staticDir: process.env.MEDIA_DIRECTORY || 'media',
    mimeTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
      'application/pdf',
      'text/plain',
      'text/markdown',
    ],
    imageSizes: [
      { name: 'card', width: 720, height: 480, position: 'centre' },
      { name: 'hero', width: 1600, height: 900, position: 'centre' },
    ],
  },
  admin: {
    useAsTitle: 'altText',
    group: 'Assets',
    defaultColumns: ['filename', 'mimeType', 'isPublic', 'uploadedBy', 'updatedAt'],
  },
  access: {
    read: ({ req }) => {
      if (canReviewContent(req.user)) return true
      if (req.user?.collection === 'users') {
        const ownOrPublic: Where = {
          or: [
            { isPublic: { equals: true } },
            { uploadedBy: { equals: req.user.id } },
          ],
        }
        return ownOrPublic
      }
      const publicWhere: Where = { isPublic: { equals: true } }
      return publicWhere
    },
    create: ({ req }) => canAuthorContent(req.user),
    update: ({ req }) => canReviewContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create' && req.user?.collection === 'users') {
          data.uploadedBy = req.user.id
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'altText', type: 'text', maxLength: 240 },
    { name: 'caption', type: 'text', maxLength: 500 },
    {
      name: 'scanStatus',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'Pending scan', value: 'pending' },
        { label: 'Clean', value: 'clean' },
        { label: 'Rejected', value: 'rejected' },
      ],
      access: {
        create: ({ req }) => canReviewContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'uploadedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'isPublic',
      type: 'checkbox',
      defaultValue: false,
      access: {
        create: ({ req }) => canReviewContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'securityReviewedAt',
      type: 'date',
      access: {
        create: ({ req }) => canReviewContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
      admin: { position: 'sidebar' },
    },
  ],
  timestamps: true,
}
