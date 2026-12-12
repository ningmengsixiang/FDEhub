import type { CollectionConfig } from 'payload'
import { auditAfterChange } from '../hooks/audit'
import { isAdmin, isOwner } from '../access/rbac'

export const Members: CollectionConfig = {
  slug: 'members',
  labels: { singular: '社区会员', plural: '社区会员' },
  auth: {
    verify: {
      generateEmailSubject: () => 'FDEhub 会员邮箱验证',
      generateEmailHTML: ({ token, user }) => {
        const baseURL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
        const verificationURL = new URL('/verify-email', baseURL)
        verificationURL.searchParams.set('token', token)

        const escapedEmail = String(user?.email || '').replace(/[&<>"']/g, (character) => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[character] || character)
        const escapedURL = verificationURL.toString().replace(/&/g, '&amp;')

        return `<!doctype html>
<html lang="zh-CN">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
  <body style="margin:0;background:#0b0d12;color:#f4f2ec;font-family:Arial,'Microsoft YaHei',sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0b0d12;padding:32px 16px">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#151922;border:1px solid #343b48;border-radius:12px;padding:36px">
          <tr><td>
            <p style="margin:0 0 16px;color:#c7a96b;letter-spacing:3px;font-size:12px">FDEHUB · MEMBER SECURITY</p>
            <h1 style="margin:0 0 20px;font-size:24px">验证你的会员邮箱</h1>
            <p style="color:#d7d9df;line-height:1.8">您好，${escapedEmail}：</p>
            <p style="color:#d7d9df;line-height:1.8">感谢注册 FDEhub。请确认你可以访问此邮箱，以激活会员账号。验证链接为一次性链接，请勿转发给他人。</p>
            <p style="margin:28px 0">
              <a href="${escapedURL}" style="display:inline-block;padding:13px 24px;background:#c7a96b;color:#111318;text-decoration:none;font-weight:700;border-radius:6px">验证邮箱并激活账号</a>
            </p>
            <p style="color:#a8acb7;font-size:12px;line-height:1.7">如果按钮无法使用，请复制以下地址到浏览器：<br><a href="${escapedURL}" style="color:#d7bd83;word-break:break-all">${escapedURL}</a></p>
            <p style="color:#858b98;font-size:12px;line-height:1.7">如果你没有注册 FDEhub，请忽略这封邮件。</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`
      },
    },
    tokenExpiration: 60 * 60 * 24 * 7,
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    useSessions: true,
    forgotPassword: {
      expiration: 60 * 60 * 1000,
      minRequestInterval: 60 * 1000,
      generateEmailSubject: () => 'FDEhub 会员密码重置',
      generateEmailHTML: (args) => {
        const token = args?.token || ''
        const user = args?.user
        const baseURL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
        const resetURL = new URL('/reset-password', baseURL)
        resetURL.searchParams.set('token', token)

        const escapedEmail = String(user?.email || '').replace(/[&<>"']/g, (character) => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[character] || character)
        const escapedURL = resetURL.toString().replace(/&/g, '&amp;')

        return `<!doctype html>
<html lang="zh-CN">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
  <body style="margin:0;background:#0b0d12;color:#f4f2ec;font-family:Arial,'Microsoft YaHei',sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0b0d12;padding:32px 16px">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#151922;border:1px solid #343b48;border-radius:12px;padding:36px">
          <tr><td>
            <p style="margin:0 0 16px;color:#c7a96b;letter-spacing:3px;font-size:12px">FDEHUB · MEMBER SECURITY</p>
            <h1 style="margin:0 0 20px;font-size:24px">重置你的会员密码</h1>
            <p style="color:#d7d9df;line-height:1.8">您好，${escapedEmail}：</p>
            <p style="color:#d7d9df;line-height:1.8">我们收到了重置 FDEhub 会员密码的请求。点击下方按钮设置新密码。此链接将在 1 小时后失效，且只能使用一次。</p>
            <p style="margin:28px 0">
              <a href="${escapedURL}" style="display:inline-block;padding:13px 24px;background:#c7a96b;color:#111318;text-decoration:none;font-weight:700;border-radius:6px">重置密码</a>
            </p>
            <p style="color:#a8acb7;font-size:12px;line-height:1.7">如果按钮无法使用，请复制以下地址到浏览器：<br><a href="${escapedURL}" style="color:#d7bd83;word-break:break-all">${escapedURL}</a></p>
            <p style="color:#858b98;font-size:12px;line-height:1.7">如果你没有发起此请求，请忽略这封邮件。你的密码不会因此发生变化。</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`
      },
    },
  },
  admin: {
    useAsTitle: 'displayName',
    group: '社区管理',
    defaultColumns: ['displayName', 'email', 'status', 'createdAt'],
  },
  access: {
    create: () => false, // All registrations must pass through the validated server endpoint.
    read: ({ req }) =>
      isAdmin(req.user)
        ? true
        : req.user?.collection === 'members' && req.user.status === 'active'
          ? { id: { equals: req.user.id } }
          : false,
    update: ({ req }) =>
      isAdmin(req.user)
        ? true
        : req.user?.collection === 'members' && req.user.status === 'active'
          ? { id: { equals: req.user.id } }
          : false,
    delete: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: 'displayName', label: '显示名称', type: 'text', required: true, maxLength: 80 },
    { name: 'bio', label: '个人简介', type: 'textarea', maxLength: 600 },
    { name: 'jobTitle', label: '职业 / 岗位', type: 'text', maxLength: 120 },
    {
      name: 'focusAreas', label: '关注方向',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'AI Agent 工程', value: 'agent' },
        { label: '企业系统集成', value: 'integration' },
        { label: 'RAG 与数据工程', value: 'rag' },
        { label: '生产工程', value: 'production' },
        { label: 'FDE 职业发展', value: 'career' },
      ],
    },
    {
      name: 'status', label: '账号状态',
      type: 'select',
      defaultValue: 'active',
      options: [
        { label: '正常', value: 'active' },
        { label: '已暂停', value: 'suspended' },
      ],
      access: {
        create: () => false,
        update: ({ req }) => isAdmin(req.user),
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'termsAcceptedAt', label: '接受会员条款时间',
      type: 'date',
      access: { update: () => false },
      admin: { readOnly: true, position: 'sidebar' },
    },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === 'create') {
          data.status = 'active'
          data.termsAcceptedAt = new Date().toISOString()
        }
        if (req.user?.collection === 'members' && !isOwner(req.user, data.id)) {
          delete data.status
          delete data.termsAcceptedAt
        }
        return data
      },
    ],
  },
  timestamps: true,
}
