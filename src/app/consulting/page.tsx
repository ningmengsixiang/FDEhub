import Link from 'next/link'
import { InquiryForm } from '@/components/InquiryForm'
import { SiteShell } from '@/components/SiteShell'

export const metadata = { title: '专家咨询｜FDEhub' }

const directions = [
  ['职业发展','FDE 能力规划、作品集、学习路线与面试准备。'],
  ['技术架构','系统设计、技术选型、API 集成和架构评审。'],
  ['AI Agent 部署','Agent 工具调用、RAG、模型评测、生产环境问题。'],
  ['企业 AI 落地','场景评估、PoC 规划、数据治理和实施路线。'],
]

export default function ConsultingPage() {
  return (
    <SiteShell>
      <section className="page-hero"><div className="wrap">
        <p className="eyebrow">EXPERT CONSULTING</p>
        <h1>把复杂问题带来，<br />一起找到可执行的路径。</h1>
        <p className="lead">面向 FDE 工程师和企业技术团队，提供职业发展、技术架构、AI Agent 部署与企业 AI 落地方面的专业交流入口。</p>
      </div></section>
      <section className="section"><div className="wrap grid two">
        <div>
          <div className="section-title"><h2>咨询方向</h2><p>先厘清问题和预期，再判断适合的咨询方式。</p></div>
          {directions.map(([title,summary]) => <article className="content-card compact" key={title}><h3>{title}</h3><p>{summary}</p></article>)}
          <p className="hint">咨询申请属于意向收集，不代表已经预约或保证一定提供服务。正式上线前将公布承接方式与响应规则。</p>
        </div>
        <div className="content-card form-card">
          <p className="eyebrow">CONSULTATION REQUEST</p>
          <h2>提交咨询意向</h2>
          <InquiryForm />
          <p className="hint">提交后将进入 FDEhub 团队的需求评估与跟进流程。</p>
        </div>
      </div></section>
    </SiteShell>
  )
}
