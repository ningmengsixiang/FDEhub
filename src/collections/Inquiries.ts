import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { isAdmin } from '../access/rbac'

export const Inquiries: CollectionConfig = {
  slug: 'inquiries',
  labels: { singular: '企业合作咨询', plural: '企业合作咨询' },
  admin: {
    useAsTitle: 'inquiryNo',
    group: '运营管理',
    defaultColumns: ['inquiryNo', 'serviceType', 'status', 'member', 'contactEmail', 'createdAt'],
    description: '仅限运营管理人员查看的企业咨询线索，由公开咨询接口校验后创建。',
  },
  access: {
    read: ({ req }) => isAdmin(req.user),
    create: () => false,
    update: ({ req }) => isAdmin(req.user),
    delete: ({ req }) => req.user?.collection === 'users' && req.user?.role === 'super-admin',
  },
  fields: [
    { name: 'inquiryNo', label: '咨询编号', type: 'text', required: true, unique: true, index: true },
    { name: 'member', label: '提交会员', type: 'relationship', relationTo: 'members', index: true, access: { create: () => false, update: () => false }, admin: { position: 'sidebar', readOnly: true } },
    {
      name: 'serviceType',
      label: '咨询类型',
      type: 'select',
      required: true,
      options: [
        { label: '职业发展', value: 'career' },
        { label: '技术架构评审', value: 'architecture' },
        { label: 'AI Agent 部署', value: 'ai_deployment' },
        { label: '企业 AI 落地', value: 'enterprise_ai' },
        { label: '其他合作', value: 'other' },
      ],
    },
    { name: 'description', label: '需求描述', type: 'textarea', required: true, maxLength: 5000 },
    { name: 'contactEmail', label: '联系邮箱', type: 'email' },
    { name: 'contactPhone', label: '联系电话', type: 'text', maxLength: 40 },
    { name: 'displayName', label: '联系人称呼', type: 'text', maxLength: 100 },
    { name: 'company', label: '企业 / 团队', type: 'text', maxLength: 160 },
    { name: 'industry', label: '所属行业', type: 'text', maxLength: 120 },
    { name: 'consentAt', label: '信息处理授权时间', type: 'date', required: true },
    { name: 'consentTextVersion', label: '授权文本版本', type: 'text', defaultValue: 'v1.0' },
    { name: 'source', label: '咨询来源', type: 'text', defaultValue: 'website' },
    {
      name: 'status',
      label: '跟进状态',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: '待处理', value: 'new' },
        { label: '需要补充信息', value: 'need_info' },
        { label: '评估中', value: 'evaluating' },
        { label: '已联系', value: 'contacted' },
        { label: '已关闭', value: 'closed' },
        { label: '垃圾信息', value: 'spam' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'assignedTo', label: '负责人', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar' } },
    { name: 'closedAt', label: '关闭时间', type: 'date', admin: { position: 'sidebar' } },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [
      ({ data, operation }) => {
        if (operation === 'create' && !data.inquiryNo) {
          const year = new Date().getUTCFullYear()
          data.inquiryNo = `FDE-${year}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
          data.status = 'new'
        }
        return data
      },
    ],
  },
  timestamps: true,
}
