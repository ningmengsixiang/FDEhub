import { notFound } from 'next/navigation'
import { SubscriptionActionForm } from '@/components/SubscriptionActionForm'
import { SiteShell } from '@/components/SiteShell'

type PageArgs = { searchParams: Promise<{ token?: string }> }

export const metadata = { title: '退订 FDEhub 更新' }

export default async function UnsubscribePage({ searchParams }: PageArgs) {
  const { token = '' } = await searchParams
  if (!/^[a-f0-9]{64}$/i.test(token)) notFound()
  return (
    <SiteShell>
      <section className="site-shell subscription-status">
        <p className="site-eyebrow">EMAIL PREFERENCES</p>
        <h1>确认退订</h1>
        <p className="site-lead">确认后，你将不再收到 FDEhub 邮件更新。此操作不会删除你的社区会员账号。</p>
        <SubscriptionActionForm mode="unsubscribe" token={token} />
      </section>
    </SiteShell>
  )
}
