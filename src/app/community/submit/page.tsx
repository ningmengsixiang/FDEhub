import Link from 'next/link'
import { CommunityPostForm } from '@/components/CommunityPostForm'
import { SiteShell } from '@/components/SiteShell'

export const metadata = { title: '社区投稿｜FDEhub' }

export default function CommunitySubmitPage() {
  return (
    <SiteShell>
      <section className="site-shell section-hero">
        <p className="site-eyebrow">COMMUNITY CONTRIBUTION</p>
        <h1>分享你的工程实践</h1>
        <p className="site-lead">
          记录真实问题、实施过程和验证结果。提交后由编辑团队审核，确保内容清晰、可复用且不包含未授权信息。
        </p>
      </section>
      <section className="site-shell community-submit-layout">
        <CommunityPostForm />
        <aside className="community-submit-aside">
          <h2>投稿建议</h2>
          <ul>
            <li>说明真实业务场景和问题边界。</li>
            <li>标明技术栈、版本、前置条件和实施步骤。</li>
            <li>提供验证方法、结果指标与限制条件。</li>
            <li>对真实客户案例取得授权并完成脱敏。</li>
            <li>分享可以复用的经验，而不是只贴结论。</li>
          </ul>
          <p className="note">提交需要登录且完成邮箱验证的会员账号。</p>
          <Link href="/community">返回社区</Link>
        </aside>
      </section>
    </SiteShell>
  )
}
