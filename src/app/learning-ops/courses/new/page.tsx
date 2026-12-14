import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { canAuthorContent } from '@/access/rbac'
import { NewCourseForm } from '@/components/NewCourseForm'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'
export const metadata = { title: '新建课程｜FDEhub' }

export default async function NewCoursePage() {
  const payload = await getPayloadClient()
  const auth = await payload.auth({ headers: await headers(), canSetHeaders: false })
  if (!canAuthorContent(auth.user)) redirect('/admin/login')
  return <NewCourseForm />
}
