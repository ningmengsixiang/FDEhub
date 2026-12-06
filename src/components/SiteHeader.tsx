import Link from 'next/link'

const links = [
  ['FDE 学院', '/academy'],
  ['工程实践', '/engineering'],
  ['交付中心', '/delivery'],
  ['资源中心', '/resources'],
  ['社区', '/community'],
  ['咨询合作', '/consulting'],
]

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-shell site-header-inner">
        <Link className="site-brand" href="/" aria-label="FDEhub 首页">
          <span className="site-brand-mark">F</span>
          <span>fdehub</span>
        </Link>
        <nav className="site-nav" aria-label="主导航">
          {links.map(([label, href]) => (
            <Link key={href} href={href}>{label}</Link>
          ))}
        </nav>
        <div className="site-header-actions">
          <Link className="site-text-link" href="/dashboard">我的工作台</Link>
          <Link className="site-button site-button-primary" href="/register">加入 FDEhub</Link>
        </div>
      </div>
    </header>
  )
}
