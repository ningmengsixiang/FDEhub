import Image from 'next/image'
import Link from 'next/link'
import { NewsletterForm } from './NewsletterForm'

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-shell site-footer-grid">
        <div>
          <Link className="site-brand" href="/" aria-label="FDEhub 首页">
            <Image src="/prototype/assets/fdehub-logo-day.svg" alt="FDEhub" width={286} height={92} className="site-logo site-logo-day" unoptimized />
            <Image src="/prototype/assets/fdehub-logo-night.svg" alt="FDEhub" width={286} height={92} className="site-logo site-logo-night" unoptimized />
          </Link>
          <p>Forward Deployed Engineer Hub</p>
          <p className="site-muted">Build. Deploy. Deliver.</p>
        </div>
        <div>
          <strong>探索 FDEhub</strong>
          <Link href="/academy">FDE 学院</Link>
          <Link href="/engineering">工程实践</Link>
          <Link href="/delivery">交付案例</Link>
        </div>
        <div>
          <strong>加入协作</strong>
          <Link href="/community">社区</Link>
          <Link href="/resources">资源中心</Link>
          <Link href="/consulting">咨询合作</Link>
        </div>
        <div>
          <strong>平台</strong>
          <Link href="/dashboard">我的工作台</Link>
          <Link href="/login">会员登录</Link>
          <Link href="/prototype/index.html">设计原型</Link>
        </div>
        <div className="footer-newsletter">
          <strong>订阅 FDEhub 更新</strong>
          <p>获取工程实践、技术资源与平台动态。</p>
          <NewsletterForm />
        </div>
      </div>
      <div className="site-shell site-footer-bottom">© 2026 FDEhub. All rights reserved.</div>
    </footer>
  )
}
