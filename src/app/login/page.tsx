import { AuthForm } from '@/components/AuthForm'
import { SiteShell } from '@/components/SiteShell'
import { getSafeReturnPath } from '@/server/safe-return-path'

export const metadata = { title: '会员登录｜FDEhub' }

type PageProps = { searchParams: Promise<{ next?: string }> }

export default async function LoginPage({ searchParams }: PageProps) {
  const params = await searchParams
  const redirectTo = getSafeReturnPath(params.next)

  return <SiteShell><AuthForm mode="login" redirectTo={redirectTo} /></SiteShell>
}
