import type { CollectionConfig, Where } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canReviewContent, isAdmin, isMember } from '../access/rbac'

export const CommunityPosts: CollectionConfig = {
  slug: 'community-posts',
  labels: { singular: '社区投稿', plural: '社区投稿' },
  admin: {
    useAsTitle: 'title',
    group: '社区管理',
    defaultColumns: ['title', 'postType', 'status', 'author', 'createdAt'],
  },
  access: {
    read: ({ req }) => {
      if (canReviewContent(req.user)) return true
      const publicWhere: Where = {
        and: [
          { status: { equals: 'published' } },
          { publishedAt: { less_than_equal: new Date().toISOString() } },
        ],
      }
      if (isMember(req.user)) {
        const memberWhere: Where = {
          or: [
            publicWhere,
            { author: { equals: req.user?.id } },
          ],
        }
        return memberWhere
      }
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
      name: 'postType', label: '投稿类型',
      type: 'select',
      required: true,
      options: [
        { label: '工程实践', value: 'practice' },
        { label: '技术讨论', value: 'discussion' },
        { label: '案例复盘', value: 'case' },
        { label: '工具资源', value: 'resource' },
      ],
    },
    { name: 'title', label: '标题', type: 'text', required: true, maxLength: 120 },
    { name: 'slug', label: '访问标识', type: 'text', unique: true, index: true },
    { name: 'topic', label: '主题标签', type: 'text', required: true, maxLength: 80 },
    { name: 'summary', label: '内容摘要', type: 'textarea', required: true, maxLength: 500 },
    { name: 'body', label: '正文内容', type: 'richText', required: true },
    { name: 'author', label: '投稿会员', type: 'relationship', relationTo: 'members', required: true, access: { create: ({ req }) => isMember(req.user), update: ({ req }) => canReviewContent(req.user) }, admin: { position: 'sidebar' } },
    {
      name: 'status', label: '审核状态',
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: '草稿', value: 'draft' },
        { label: '审核中', value: 'in_review' },
        { label: '需要修改', value: 'revision_requested' },
        { label: '已发布', value: 'published' },
        { label: '未通过', value: 'rejected' },
      ],
      access: {
        create: ({ req }) => canReviewContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
      admin: { position: 'sidebar' },
    },
    { name: 'publishedAt', label: '发布时间', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, admin: { position: 'sidebar' } },
    { name: 'moderationNote', label: '审核意见', type: 'textarea', maxLength: 1000, access: { create: ({ req }) => canReviewContent(req.user), read: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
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
        if (!data.status) data.status = 'in_review'
      }
      if (data.status === 'published' && !data.publishedAt) data.publishedAt = new Date().toISOString()
      return data
    }],
  },
  timestamps: true,
}
