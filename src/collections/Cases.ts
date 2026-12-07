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
  labels: { singular: '交付案例', plural: '交付案例' },
  admin: {
    useAsTitle: 'title',
    group: '内容管理',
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
    { name: 'title', label: '标题', type: 'text', required: true, maxLength: 160 },
    { name: 'slug', label: '访问标识', type: 'text', required: true, unique: true, index: true },
    { name: 'summary', label: '案例摘要', type: 'textarea', required: true, maxLength: 500 },
    { name: 'caseKind', label: '案例类型', type: 'select', required: true, options: [
      { label: '模拟案例', value: 'simulated' },
      { label: '参考资料分析', value: 'reference_analysis' },
      { label: '已授权真实案例', value: 'real_authorized' },
    ] },
    { name: 'industry', label: '所属行业', type: 'text', required: true },
    { name: 'problem', label: '业务问题', type: 'richText', required: true },
    { name: 'solution', label: '解决方案', type: 'richText', required: true },
    { name: 'implementation', label: '实施过程', type: 'richText', required: true },
    { name: 'outcomes', label: '交付结果', type: 'array', fields: [
      { name: 'metric', label: '指标名称', type: 'text', required: true },
      { name: 'value', label: '指标结果', type: 'text', required: true },
      { name: 'method', label: '统计口径', type: 'textarea' },
    ] },
    { name: 'authorizationStatus', label: '案例授权状态', type: 'select', defaultValue: 'not_granted', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, options: [
      { label: '未获得授权', value: 'not_granted' },
      { label: '已申请授权', value: 'requested' },
      { label: '已获得授权', value: 'authorized' },
    ] },
    { name: 'authorizationNote', label: '授权说明', type: 'textarea', maxLength: 1000, access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'redactionStatus', label: '信息脱敏状态', type: 'select', defaultValue: 'pending', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, options: [
      { label: '待处理', value: 'pending' },
      { label: '已完成', value: 'complete' },
    ] },
    { name: 'editorialStatus', label: '内容审核状态', type: 'select', defaultValue: 'draft', options: [
      { label: '草稿', value: 'draft' }, { label: '审核中', value: 'in_review' },
      { label: '审核通过', value: 'approved' }, { label: '已发布', value: 'published' },
      { label: '已归档', value: 'archived' },
    ], access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'publishedAt', label: '发布时间', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'author', label: '作者', type: 'relationship', relationTo: 'users', required: true, access: { create: ({ req }) => canAuthorContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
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
