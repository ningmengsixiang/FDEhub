import type { CollectionConfig, Where } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canAuthorContent, canReviewContent } from '../access/rbac'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: '媒体文件', plural: '媒体文件' },
  upload: {
    staticDir: process.env.MEDIA_DIRECTORY || 'media',
    mimeTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
      'video/mp4',
      'video/webm',
      'video/quicktime',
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
    group: '素材管理',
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
    { name: 'altText', label: '替代文本', type: 'text', maxLength: 240 },
    { name: 'caption', label: '图片说明', type: 'text', maxLength: 500 },
    {
      name: 'scanStatus',
      label: '安全扫描状态',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: '等待扫描', value: 'pending' },
        { label: '安全', value: 'clean' },
        { label: '已拒绝', value: 'rejected' },
      ],
      access: {
        create: ({ req }) => canReviewContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'uploadedBy',
      label: '上传人',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'isPublic',
      label: '允许公开访问',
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
      label: '安全检查时间',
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
