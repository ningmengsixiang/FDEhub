import Image from 'next/image'
import Link from 'next/link'

const footerLinks = [
  ['关于我们', '/about'],
  ['FDE 学院', '/academy'],
  ['工程实践', '/engineering'],
  ['交付中心', '/delivery'],
  ['资源中心', '/resources'],
  ['社区', '/community'],
  ['合作机会', '/consulting'],
  ['设计规范', '/prototype/design-system.html'],
] as const

export function SiteFooter() {
  return (
    <footer className="cyber-footer">
      <div className="cyber-wrap footer-inner">
        <div>
          <Link className="footer-brand" href="/" aria-label="FDEhub 首页">
            <Image src="/prototype/assets/fdehub-logo-day.svg" alt="FDEhub" width={286} height={92} className="logo-day" unoptimized />
            <Image src="/prototype/assets/fdehub-logo-night.svg" alt="FDEhub" width={286} height={92} className="logo-night" unoptimized />
          </Link>
          <small>FDE Engineer Operating Platform</small>
        </div>
        <nav aria-label="页脚导航">
          {footerLinks.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
        <div className="socials">
          <a href="https://github.com/ningmengsixiang/FDEhub" aria-label="GitHub" target="_blank" rel="noreferrer">
            <span className="material-symbols-rounded" aria-hidden="true">code</span>
          </a>
          <Link href="/community" aria-label="FDE 社区"><span className="material-symbols-rounded" aria-hidden="true">groups</span></Link>
        </div>
        <small className="copyright">© 2026 FDEhub. All rights reserved.</small>
      </div>
    </footer>
  )
}
