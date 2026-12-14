import { headers } from 'next/headers'
import type { ComponentProps } from 'react'
import { notFound, redirect } from 'next/navigation'
import { canAuthorContent } from '@/access/rbac'
import { CourseEditor } from '@/components/CourseEditor'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'
export const metadata = { title: '课程编辑器｜FDEhub' }
type Props = { params: Promise<{ courseId: string }> }

export default async function CourseEditorPage({ params }: Props) {
  const { courseId } = await params
  const payload = await getPayloadClient()
  const requestHeaders = await headers()
  const auth = await payload.auth({ headers: requestHeaders, canSetHeaders: false })
  if (!canAuthorContent(auth.user)) redirect('/admin/login')
  const id = Number(courseId)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const course = await payload.findByID({ collection: 'courses', id, user: auth.user, overrideAccess: false, depth: 1 }).catch(() => null)
  if (!course) notFound()
  const [sectionResult, lessonResult] = await Promise.all([
    payload.find({ collection: 'course-sections', where: { course: { equals: id } }, sort: 'sortOrder', limit: 500, user: auth.user, overrideAccess: false, depth: 0 }),
    payload.find({ collection: 'course-lessons', where: { course: { equals: id } }, sort: 'sortOrder', limit: 1000, user: auth.user, overrideAccess: false, depth: 0 }),
  ])
  const sections = sectionResult.docs
  const coverMedia = typeof course.coverImage === 'object' && course.coverImage ? course.coverImage : null
  const editorCourse = { ...course, coverImageId: coverMedia?.id || (typeof course.coverImage === 'number' ? course.coverImage : null), coverImageUrl: coverMedia?.url || '', coverImageScanStatus: coverMedia?.scanStatus || '', coverImageIsPublic: Boolean(coverMedia?.isPublic) }
  const lessons = lessonResult.docs.map((lesson) => ({
    ...lesson,
    sectionIndex: sections.findIndex((section) => String(section.id) === String(typeof lesson.section === 'object' ? lesson.section.id : lesson.section)),
    articleText: Array.isArray(lesson.content?.root?.children) ? lesson.content.root.children.map((node) => Array.isArray(node.children) ? node.children.map((child) => child.text || '').join('') : '').join('\n\n') : '',
  }))
  const editorProps = { initialCourse: editorCourse, initialSections: sections, initialLessons: lessons } as unknown as ComponentProps<typeof CourseEditor>
  return <CourseEditor {...editorProps} />
}
