import { AuthForm } from '@/components/AuthForm'
import { SiteShell } from '@/components/SiteShell'

export const metadata = { title: '会员登录｜FDEhub' }

export default function LoginPage() {
  return <SiteShell><AuthForm mode="login" /></SiteShell>
}
