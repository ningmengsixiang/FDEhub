import Link from 'next/link'
import { notFound } from 'next/navigation'
import { SiteShell } from '@/components/SiteShell'

type PageArgs = { params: Promise<{ status: string }> }

const copy = {
  confirmed: {
    eyebrow: 'SUBSCRIPTION CONFIRMED',
    title: '订阅已确认',
    body: '你的邮箱已完成验证。我们会不定期分享 FDE 工程实践、技术资源和平台更新。',
  },
  unsubscribed: {
    eyebrow: 'SUBSCRIPTION UPDATED',
    title: '已成功退订',
    body: '你将不再收到 FDEhub 邮件更新。感谢你曾经关注我们。',
  },
  invalid: {
    eyebrow: 'LINK EXPIRED OR INVALID',
    title: '链接已失效',
    body: '该确认或退订链接无效或已过期。你可以返回网站重新提交订阅。',
  },
} as const

export default async function SubscriptionStatusPage({ params }: PageArgs) {
  const { status } = await params
  if (!Object.hasOwn(copy, status)) notFound()
  const item = copy[status as keyof typeof copy]
  return (
    <SiteShell>
      <section className="site-shell subscription-status">
        <p className="site-eyebrow">{item.eyebrow}</p>
        <h1>{item.title}</h1>
        <p className="site-lead">{item.body}</p>
        <Link className="site-button site-button-primary" href="/">返回 FDEhub</Link>
      </section>
    </SiteShell>
  )
}
