import type { CollectionConfig } from 'payload'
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
    defaultColumns: ['filename', 'mimeType', 'isPublic', 'updatedAt'],
  },
  access: {
    read: ({ req }) => (canReviewContent(req.user) ? true : { isPublic: { equals: true } }),
    create: ({ req }) => canAuthorContent(req.user),
    update: ({ req }) => canReviewContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'altText', type: 'text', maxLength: 240 },
    { name: 'caption', type: 'text', maxLength: 500 },
    { name: 'isPublic', type: 'checkbox', defaultValue: false, access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, admin: { position: 'sidebar' } },
    { name: 'securityReviewedAt', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, admin: { position: 'sidebar' } },
  ],
  timestamps: true,
}
