import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canAuthorContent, canReviewContent } from '../access/rbac'
import { courseAwareMediaReadAccess } from '../access/media-access'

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
    read: courseAwareMediaReadAccess,
    create: ({ req }) => canAuthorContent(req.user),
    update: ({ req }) => canReviewContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [
      ({ data, operation, req, originalDoc }) => {
        if (operation === 'create' && req.user?.collection === 'users') {
          data.uploadedBy = req.user.id
        }

        const isPublic = data.isPublic ?? originalDoc?.isPublic ?? false
        const scanStatus = data.scanStatus ?? originalDoc?.scanStatus ?? 'pending'
        const securityReviewedAt = data.securityReviewedAt ?? originalDoc?.securityReviewedAt
        if (isPublic && (scanStatus !== 'clean' || !securityReviewedAt)) {
          throw new Error('Public media requires a clean security scan and a completed security review.')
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
