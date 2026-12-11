import { PasswordRecoveryForm } from '@/components/PasswordRecoveryForm'
import { SiteShell } from '@/components/SiteShell'

export const metadata = {
  title: '找回密码｜FDEhub 会员中心',
  robots: { index: false, follow: false },
}

export default function ForgotPasswordPage() {
  return <SiteShell><PasswordRecoveryForm mode="forgot" /></SiteShell>
}
