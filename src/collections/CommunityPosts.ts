import type { CollectionConfig, Where } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canReviewContent, isAdmin, isMember } from '../access/rbac'

export const CommunityPosts: CollectionConfig = {
  slug: 'community-posts',
  admin: {
    useAsTitle: 'title',
    group: 'Community',
    defaultColumns: ['title', 'postType', 'status', 'author', 'createdAt'],
  },
  access: {
    read: ({ req }) => {
      if (canReviewContent(req.user)) return true
      if (isMember(req.user)) {
        const memberWhere: Where = {
          or: [
            { status: { equals: 'published' } },
            { author: { equals: req.user?.id } },
          ],
        }
        return memberWhere
      }
      const publicWhere: Where = { status: { equals: 'published' } }
      return publicWhere
    },
    create: ({ req }) => isMember(req.user),
    update: ({ req }) => {
      if (canReviewContent(req.user)) return true
      if (isMember(req.user)) {
        const ownedDrafts: Where = {
          and: [
            { author: { equals: req.user?.id } },
            { status: { in: ['draft', 'revision_requested'] } },
          ],
        }
        return ownedDrafts
      }
      return false
    },
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    {
      name: 'postType',
      type: 'select',
      required: true,
      options: [
        { label: 'Engineering practice', value: 'practice' },
        { label: 'Discussion', value: 'discussion' },
        { label: 'Case retrospective', value: 'case' },
        { label: 'Resource', value: 'resource' },
      ],
    },
    { name: 'title', type: 'text', required: true, maxLength: 120 },
    { name: 'slug', type: 'text', unique: true, index: true },
    { name: 'topic', type: 'text', required: true, maxLength: 80 },
    { name: 'summary', type: 'textarea', required: true, maxLength: 500 },
    { name: 'body', type: 'richText', required: true },
    { name: 'author', type: 'relationship', relationTo: 'members', required: true, access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, admin: { position: 'sidebar' } },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'In review', value: 'in_review' },
        { label: 'Revision requested', value: 'revision_requested' },
        { label: 'Published', value: 'published' },
        { label: 'Rejected', value: 'rejected' },
      ],
      access: {
        create: ({ req }) => canReviewContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
      admin: { position: 'sidebar' },
    },
    { name: 'publishedAt', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, admin: { position: 'sidebar' } },
    { name: 'moderationNote', type: 'textarea', maxLength: 1000, access: { create: ({ req }) => canReviewContent(req.user), read: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [({ data, operation, req }) => {
      if (operation === 'create' && !data.slug) {
        const base = String(data.title || 'post')
          .normalize('NFKD')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 48)
        const suffix = crypto.randomUUID().slice(0, 8)
        data.slug = base ? `${base}-${suffix}` : `post-${suffix}`
      }
      if (operation === 'create' && isMember(req.user)) {
        data.author = req.user?.id
        data.status = 'in_review'
      }
      if (data.status === 'published' && !data.publishedAt) data.publishedAt = new Date().toISOString()
      return data
    }],
  },
  timestamps: true,
}
