import type { CollectionConfig, Where } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canAuthorContent, canReviewContent, hasStaffRole } from '../access/rbac'

const publicPublishedWhere = (): Where => ({
  and: [
    { _status: { equals: 'published' } },
    { editorialStatus: { equals: 'published' } },
    { publishedAt: { less_than_equal: new Date().toISOString() } },
  ],
})

export const Content: CollectionConfig = {
  slug: 'content',
  labels: { singular: '知识内容', plural: '知识内容' },
  admin: {
    useAsTitle: 'title',
    group: '内容管理',
    defaultColumns: ['title', 'contentType', 'editorialStatus', '_status', 'updatedAt'],
    listSearchableFields: ['title', 'excerpt', 'slug'],
  },
  access: {
    read: ({ req }) =>
      canReviewContent(req.user)
        ? true
        : req.user?.collection === 'users'
          ? { author: { equals: req.user.id } }
          : publicPublishedWhere(),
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
  versions: {
    drafts: true,
    maxPerDoc: 30,
  },
  fields: [
    {
      name: 'contentType', label: '内容类型',
      type: 'select',
      required: true,
      options: [
        { label: '文章', value: 'article' },
        { label: '动态资讯', value: 'news' },
        { label: '专题页面', value: 'page' },
      ],
    },
    { name: 'title', label: '标题', type: 'text', required: true, maxLength: 160 },
    { name: 'slug', label: '访问标识', type: 'text', required: true, unique: true, index: true },
    { name: 'excerpt', label: '内容摘要', type: 'textarea', required: true, maxLength: 500 },
    { name: 'body', label: '正文内容', type: 'richText', required: true },
    {
      name: 'coverImage', label: '封面图片',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'category', label: '所属分类',
      type: 'relationship',
      relationTo: 'categories',
    },
    {
      name: 'tags', label: '内容标签',
      type: 'relationship',
      relationTo: 'tags',
      hasMany: true,
    },
    {
      name: 'author', label: '作者',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      access: {
        create: ({ req }) => canAuthorContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'editorialStatus', label: '内容审核状态',
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: '草稿', value: 'draft' },
        { label: '审核中', value: 'in_review' },
        { label: '需要修改', value: 'revision_requested' },
        { label: '审核通过', value: 'approved' },
        { label: '已发布', value: 'published' },
        { label: '已归档', value: 'archived' },
      ],
      access: {
        create: ({ req }) => canReviewContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'publishedAt', label: '发布时间',
      type: 'date',
      access: {
        create: ({ req }) => canReviewContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'isFeatured', label: '设为精选',
      type: 'checkbox',
      defaultValue: false,
      access: {
        create: ({ req }) => hasStaffRole(req.user, ['super-admin', 'admin', 'editor', 'publisher']),
        update: ({ req }) => hasStaffRole(req.user, ['super-admin', 'admin', 'editor', 'publisher']),
      },
    },
    {
      name: 'seo', label: '搜索优化',
      type: 'group',
      fields: [
        { name: 'title', label: '标题', type: 'text', maxLength: 70 },
        { name: 'description', label: '搜索描述', type: 'textarea', maxLength: 180 },
        { name: 'canonicalUrl', label: '规范链接', type: 'text' },
      ],
    },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create' && req.user?.collection === 'users') {
          data.author = req.user.id
        }
        if (data.editorialStatus === 'published' && !data.publishedAt) {
          data.publishedAt = new Date().toISOString()
        }
        return data
      },
    ],
  },
  timestamps: true,
}
