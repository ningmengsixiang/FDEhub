import { DashboardPanel } from '@/components/DashboardPanel'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'

export const metadata = { title: '我的工作台｜FDEhub' }

export default function DashboardPage() {
  return (
    <SiteShell>
      <SectionHero
        eyebrow="MY WORKSPACE"
        title="我的工作台"
        description="管理会员资料，继续参与社区讨论并探索可复用的工程资源。"
      />
      <section className="site-shell page-content">
        <DashboardPanel />
      </section>
    </SiteShell>
  )
}
