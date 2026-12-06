import Link from 'next/link'
import { SiteShell } from '@/components/SiteShell'

export const metadata = { title: '社区投稿｜FDEhub' }

export default function CommunitySubmitPage() {
  return (
    <SiteShell>
      <section className="site-shell section-hero">
        <p className="site-eyebrow">COMMUNITY CONTRIBUTION</p>
        <h1>分享你的工程实践</h1>
        <p className="site-lead">社区投稿需要会员登录。你可以在工作台中管理个人资料；投稿完成后会进入编辑审核流程，通过后才会公开。</p>
        <div className="actions">
          <Link className="site-button site-button-primary" href="/login">会员登录</Link>
          <Link className="site-button" href="/register">注册会员</Link>
          <Link className="site-button" href="/community">返回社区</Link>
        </div>
      </section>
    </SiteShell>
  )
}
