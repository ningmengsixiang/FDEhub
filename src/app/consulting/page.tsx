import { InquiryForm } from '@/components/InquiryForm'
import { SectionHero } from '@/components/SectionHero'
import { SiteShell } from '@/components/SiteShell'

export const metadata = { title: '咨询合作｜FDEhub' }

export default function ConsultingPage() {
  return (
    <SiteShell>
      <SectionHero
        eyebrow="CONSULTING & COLLABORATION"
        title="让业务问题进入工程交付"
        description="围绕企业 AI Agent 部署、系统架构评审、工程交付和 FDE 职业发展，提交你的合作需求。"
      />
      <section className="site-shell consulting-layout">
        <div className="consulting-copy">
          <h2>从问题澄清开始</h2>
          <p>提交场景、目标和约束条件。FDEhub 团队会评估需求并通过你提供的联系方式跟进。</p>
          <ul>
            <li>企业 AI Agent 与知识库部署</li>
            <li>系统架构和工程方案评审</li>
            <li>AI 应用集成与生产化交付</li>
            <li>FDE 能力建设与人才协作</li>
          </ul>
        </div>
        <InquiryForm />
      </section>
    </SiteShell>
  )
}
