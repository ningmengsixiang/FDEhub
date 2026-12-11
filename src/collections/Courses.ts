import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canReviewContent, hasStaffRole } from '../access/rbac'

export const Courses: CollectionConfig = {
  slug: 'courses',
  labels: { singular: '课程', plural: '课程管理' },
  admin: {
    useAsTitle: 'title',
    group: '课程管理',
    defaultColumns: ['title', 'status', 'level', 'publishedAt', 'updatedAt'],
    listSearchableFields: ['title', 'slug', 'summary'],
  },
  access: {
    read: ({ req }) => canReviewContent(req.user) ? true : { status: { equals: 'published' } },
    create: ({ req }) => canReviewContent(req.user),
    update: ({ req }) => canReviewContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'title', label: '课程名称', type: 'text', required: true, maxLength: 160 },
    { name: 'slug', label: '访问标识', type: 'text', required: true, unique: true, index: true },
    { name: 'summary', label: '课程简介', type: 'textarea', required: true, maxLength: 600 },
    { name: 'description', label: '课程详情', type: 'richText' },
    { name: 'coverImage', label: '课程封面', type: 'upload', relationTo: 'media' },
    { name: 'category', label: '课程分类', type: 'relationship', relationTo: 'categories' },
    { name: 'tags', label: '课程标签', type: 'relationship', relationTo: 'tags', hasMany: true },
    { name: 'instructorName', label: '讲师 / 内容团队', type: 'text', maxLength: 120 },
    {
      name: 'level', label: '课程难度', type: 'select', defaultValue: 'beginner',
      options: [
        { label: '入门', value: 'beginner' },
        { label: '进阶', value: 'intermediate' },
        { label: '高级', value: 'advanced' },
      ],
    },
    { name: 'durationMinutes', label: '预计学习时长（分钟）', type: 'number', min: 0, max: 100000 },
    {
      name: 'status', label: '课程状态', type: 'select', required: true, defaultValue: 'draft',
      options: [
        { label: '草稿', value: 'draft' },
        { label: '审核中', value: 'in_review' },
        { label: '审核通过', value: 'approved' },
        { label: '已发布', value: 'published' },
        { label: '已下线', value: 'offline' },
      ],
      access: {
        create: ({ req }) => canReviewContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'isFree', label: '免费课程', type: 'checkbox', defaultValue: true,
      access: { create: () => false, update: () => false },
      admin: { position: 'sidebar', readOnly: true, description: 'V1.0 全部课程免费，此字段由服务端强制为 true。' },
    },
    {
      name: 'publishedAt', label: '发布时间', type: 'date',
      access: {
        create: ({ req }) => canReviewContent(req.user),
        update: ({ req }) => canReviewContent(req.user),
      },
      admin: { position: 'sidebar' },
    },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [({ data, operation, originalDoc, req }) => {
      const nextStatus = data.status ?? originalDoc?.status
      const previousStatus = originalDoc?.status
      if (operation === 'create' && data.status && data.status !== 'draft') {
        throw new Error('新课程必须从草稿状态开始。')
      }
      if (data.status === 'approved' && previousStatus !== 'in_review' && previousStatus !== 'approved') {
        throw new Error('课程必须先提交审核，才能通过审核。')
      }
      if (data.status === 'approved' && !hasStaffRole(req.user, ['super-admin', 'admin', 'reviewer'])) {
        throw new Error('只有审核人员或管理员可以通过课程审核。')
      }
      if ((data.status === 'published' || data.status === 'offline') && !hasStaffRole(req.user, ['super-admin', 'admin', 'publisher'])) {
        throw new Error('只有发布人员或管理员可以发布或下线课程。')
      }
      if (nextStatus === 'published') {
        if (operation === 'create' || !['approved', 'published'].includes(String(originalDoc?.status))) {
          throw new Error('课程必须先保存草稿并通过审核，才能发布。')
        }
        if (originalDoc?.status !== 'published') data.publishedAt = new Date().toISOString()
        else if (data.publishedAt === undefined) data.publishedAt = originalDoc?.publishedAt
      }
      // V1.0 invariant: paid courses are not supported.
      data.isFree = true
      if (nextStatus && nextStatus !== 'published' && nextStatus !== 'offline') data.publishedAt = null
      return data
    }],
  },
  timestamps: true,
}
