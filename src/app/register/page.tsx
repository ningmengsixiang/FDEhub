import { AuthForm } from '@/components/AuthForm'
import { SiteShell } from '@/components/SiteShell'

export const metadata = { title: '加入 FDEhub｜会员注册' }

export default function RegisterPage() {
  return <SiteShell><AuthForm mode="register" /></SiteShell>
}
