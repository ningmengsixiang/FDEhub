import type { CollectionConfig } from 'payload'
import { canAuthorContent, canReviewContent } from '../access/rbac'
import { validateCourseLesson } from './hooks/courseLessonPublishing'

export const CourseLessons: CollectionConfig = {
  slug: 'course-lessons',
  labels: { singular: '课程课时', plural: '课程课时' },
  admin: { useAsTitle: 'title', group: '学习中心', defaultColumns: ['title', 'course', 'section', 'lessonType', 'status'] },
  access: {
    read: ({ req }) => canReviewContent(req.user) ? true : { status: { equals: 'published' } },
    create: ({ req }) => canAuthorContent(req.user),
    update: ({ req }) => canAuthorContent(req.user),
    delete: ({ req }) => canReviewContent(req.user),
  },
  fields: [
    { name: 'course', label: '所属课程', type: 'relationship', relationTo: 'courses', required: true, index: true },
    { name: 'section', label: '所属章节', type: 'relationship', relationTo: 'course-sections', required: true, index: true },
    { name: 'title', label: '课时名称', type: 'text', required: true, maxLength: 160 },
    { name: 'lessonType', label: '内容形式', type: 'select', required: true, options: [{ label: '视频', value: 'video' }, { label: '图文', value: 'article' }, { label: '外部课程链接', value: 'external' }] },
    { name: 'videoUrl', label: '视频地址', type: 'text' },
    { name: 'externalUrl', label: '外部课程地址', type: 'text' },
    { name: 'content', label: '图文内容', type: 'richText' },
    { name: 'durationMinutes', label: '时长（分钟）', type: 'number', min: 0 },
    { name: 'sortOrder', label: '排序', type: 'number', defaultValue: 0 },
    { name: 'status', label: '状态', type: 'select', defaultValue: 'draft', options: [{ label: '草稿', value: 'draft' }, { label: '已发布', value: 'published' }] },
  ],
  hooks: { beforeChange: [validateCourseLesson] },
  timestamps: true,
}
