import { PasswordRecoveryForm } from '@/components/PasswordRecoveryForm'
import { SiteShell } from '@/components/SiteShell'

export const metadata = {
  title: '重置密码｜FDEhub 会员中心',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
}

type PageProps = { searchParams: Promise<{ token?: string }> }

export default async function ResetPasswordPage({ searchParams }: PageProps) {
  const params = await searchParams
  return <SiteShell><PasswordRecoveryForm mode="reset" token={params.token} /></SiteShell>
}
