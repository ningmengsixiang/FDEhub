import { DashboardPanel } from '@/components/DashboardPanel'
import { SiteShell } from '@/components/SiteShell'
import Link from 'next/link'

export const metadata = { title: '我的工作台｜FDEhub' }

export default function DashboardPage() {
  return (
    <SiteShell>
      <section className="page-hero"><div className="wrap">
        <div className="breadcrumbs"><Link href="/">首页</Link><span>/</span><span>我的工作台</span></div>
        <p className="eyebrow">MY FDE WORKSPACE</p>
        <h1>把学习与实践，<br />沉淀成自己的能力资产。</h1>
        <p className="lead">这里汇总你的会员资料、课程学习进度、收藏与最近浏览、社区投稿和咨询申请，帮助你持续积累 FDE 工程能力。</p>
        <div className="action-row">
          <Link className="site-button site-button-primary" href="/academy">继续学习</Link>
          <Link className="site-button" href="/community/submit">发布社区内容</Link>
          <Link className="site-button" href="/consulting">发起咨询</Link>
        </div>
      </div></section>
      <section className="section"><div className="wrap">
        <DashboardPanel />
      </div></section>
    </SiteShell>
  )
}
