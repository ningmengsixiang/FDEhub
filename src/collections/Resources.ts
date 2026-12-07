import type { CollectionConfig, Where } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { canAuthorContent, canReviewContent, hasStaffRole } from '../access/rbac'

const publicWhere = (): Where => ({
  and: [
    { _status: { equals: 'published' } },
    { editorialStatus: { equals: 'published' } },
    { publishedAt: { less_than_equal: new Date().toISOString() } },
  ],
})

export const Resources: CollectionConfig = {
  slug: 'resources',
  labels: { singular: '工程资源', plural: '工程资源' },
  admin: {
    useAsTitle: 'title',
    group: '内容管理',
    defaultColumns: ['title', 'resourceKind', 'licenseStatus', 'maintenanceStatus', 'editorialStatus'],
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
    { name: 'summary', label: '资源说明', type: 'textarea', required: true, maxLength: 500 },
    { name: 'resourceKind', label: '资源类型', type: 'select', required: true, options: [
      { label: '项目模板', value: 'template' }, { label: '工具', value: 'tool' },
      { label: 'Agent Skill', value: 'skill' }, { label: '检查清单', value: 'checklist' },
      { label: '技术文档', value: 'documentation' },
    ] },
    { name: 'sourceUrl', label: '资源来源链接', type: 'text' },
    { name: 'file', label: '资源文件', type: 'upload', relationTo: 'media' },
    { name: 'versionLabel', label: '版本号', type: 'text' },
    { name: 'licenseName', label: '许可证名称', type: 'text' },
    { name: 'licenseUrl', label: '许可证链接', type: 'text' },
    { name: 'licenseStatus', label: '许可证审核状态', type: 'select', defaultValue: 'unverified', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) }, options: [
      { label: '未核验', value: 'unverified' },
      { label: '已核验通过', value: 'approved' },
      { label: '受限使用', value: 'restricted' },
    ] },
    { name: 'maintenanceStatus', label: '维护状态', type: 'select', defaultValue: 'unverified', options: [
      { label: '持续维护', value: 'maintained' },
      { label: '有限维护', value: 'limited_support' },
      { label: '已停止维护', value: 'deprecated' },
      { label: '未核验', value: 'unverified' },
    ] },
    { name: 'securityReviewedAt', label: '安全检查时间', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'downloadable', label: '开放下载', type: 'checkbox', defaultValue: false, access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'editorialStatus', label: '内容审核状态', type: 'select', defaultValue: 'draft', options: [
      { label: '草稿', value: 'draft' }, { label: '审核中', value: 'in_review' },
      { label: '已核验通过', value: 'approved' }, { label: '已发布', value: 'published' },
      { label: '已归档', value: 'archived' },
    ], access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'publishedAt', label: '发布时间', type: 'date', access: { create: ({ req }) => canReviewContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
    { name: 'author', label: '作者', type: 'relationship', relationTo: 'users', required: true, access: { create: ({ req }) => canAuthorContent(req.user), update: ({ req }) => canReviewContent(req.user) } },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [({ data, operation, req, originalDoc }) => {
      if (operation === 'create' && req.user?.collection === 'users') data.author = req.user.id
      const downloadable = data.downloadable ?? originalDoc?.downloadable
      const licenseStatus = data.licenseStatus ?? originalDoc?.licenseStatus
      const securityReviewedAt = data.securityReviewedAt ?? originalDoc?.securityReviewedAt
      if (downloadable && (licenseStatus !== 'approved' || !securityReviewedAt)) {
        throw new Error('Downloadable resources require an approved license and completed security review.')
      }
      const editorialStatus = data.editorialStatus ?? originalDoc?.editorialStatus
      if (editorialStatus === 'published' && !(data.publishedAt ?? originalDoc?.publishedAt)) {
        data.publishedAt = new Date().toISOString()
      }
      return data
    }],
  },
  timestamps: true,
}
