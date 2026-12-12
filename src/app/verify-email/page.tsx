import { EmailVerificationForm } from '@/components/EmailVerificationForm'
import { SiteShell } from '@/components/SiteShell'

export const metadata = {
  title: '邮箱验证｜FDEhub 会员中心',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
}

type PageProps = { searchParams: Promise<{ token?: string }> }

export default async function VerifyEmailPage({ searchParams }: PageProps) {
  const params = await searchParams
  return <SiteShell><EmailVerificationForm initialToken={params.token} /></SiteShell>
}
