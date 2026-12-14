import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { isAdmin } from '../../access/rbac'
import { LearningOpsDashboard } from '@/components/LearningOpsDashboard'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'
export const metadata = { title: '课程运营总览｜FDEhub' }

export default async function LearningOpsPage() {
  const payload = await getPayloadClient()
  const requestHeaders = await headers()
  const auth = await payload.auth({ headers: requestHeaders, canSetHeaders: false })

  if (!isAdmin(auth.user)) redirect('/admin/login')

  return <LearningOpsDashboard staffEmail={auth.user?.email || ''} />
}
