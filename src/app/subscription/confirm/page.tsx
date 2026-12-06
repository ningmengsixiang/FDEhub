import { notFound } from 'next/navigation'
import { SubscriptionActionForm } from '@/components/SubscriptionActionForm'
import { SiteShell } from '@/components/SiteShell'

type PageArgs = { searchParams: Promise<{ token?: string }> }

export const metadata = { title: '确认订阅｜FDEhub' }

export default async function ConfirmSubscriptionPage({ searchParams }: PageArgs) {
  const { token = '' } = await searchParams
  if (!/^[a-f0-9]{64}$/i.test(token)) notFound()
  return (
    <SiteShell>
      <section className="site-shell subscription-status">
        <p className="site-eyebrow">DOUBLE OPT-IN</p>
        <h1>确认订阅 FDEhub</h1>
        <p className="site-lead">点击下方按钮确认你的邮箱。确认完成后，你将收到工程实践、技术资源和平台动态。</p>
        <SubscriptionActionForm mode="confirm" token={token} />
      </section>
    </SiteShell>
  )
}
