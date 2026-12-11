'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { ThemeToggle } from './ThemeToggle'

const toolLinks = [
  ['FDE 学院', '/academy'],
  ['工程实践', '/engineering'],
  ['交付中心', '/delivery'],
  ['资源中心', '/resources'],
] as const

const accountPaths = ['/dashboard', '/login', '/register', '/forgot-password', '/reset-password']

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href)
}

function isAccountPath(pathname: string) {
  return accountPaths.some((path) => pathname === path || pathname.startsWith(path + '/'))
}

function isToolPath(pathname: string) {
  return toolLinks.some(([, href]) => isActive(pathname, href))
}

export function SiteHeader() {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="cyber-header">
      <div className="cyber-wrap header-inner">
        <Link className="brand-lockup" href="/" aria-label="FDEhub 首页">
          <Image src="/prototype/assets/fdehub-logo-day.svg" alt="FDEhub" width={286} height={92} className="logo-day" unoptimized priority />
          <Image src="/prototype/assets/fdehub-logo-night.svg" alt="FDEhub" width={286} height={92} className="logo-night" unoptimized priority />
        </Link>
        <nav className="primary-nav" aria-label="主导航">
          <Link href="/" aria-current={isActive(pathname, '/') ? 'page' : undefined}>首页</Link>
          <Link href="/community" aria-current={isActive(pathname, '/community') ? 'page' : undefined}>社区</Link>
          <details className="nav-dropdown">
            <summary aria-current={isToolPath(pathname) ? 'page' : undefined}>工具</summary>
            <div className="nav-dropdown-panel" aria-label="工具分区">
              {toolLinks.map(([label, href]) => (
                <Link key={href} href={href} aria-current={isActive(pathname, href) ? 'page' : undefined}>{label}</Link>
              ))}
            </div>
          </details>
          <Link href="/dashboard" aria-current={isAccountPath(pathname) ? 'page' : undefined}>我的</Link>
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          <Link className="header-join-button" href="/register">加入 FDEhub <span className="material-symbols-rounded" aria-hidden="true">arrow_forward</span></Link>
          <button
            className="mobile-toggle header-icon-button"
            type="button"
            aria-label={mobileOpen ? '收起导航' : '展开导航'}
            aria-expanded={mobileOpen}
            aria-controls="fdehub-mobile-navigation"
            onClick={() => setMobileOpen((value) => !value)}
          >
            <span className="material-symbols-rounded" aria-hidden="true">{mobileOpen ? 'close' : 'menu'}</span>
          </button>
        </div>
      </div>
      <nav id="fdehub-mobile-navigation" className={`cyber-wrap mobile-nav${mobileOpen ? ' open' : ''}`} aria-label="移动端导航">
        <Link href="/" aria-current={isActive(pathname, '/') ? 'page' : undefined} onClick={() => setMobileOpen(false)}>首页</Link>
        <Link href="/community" aria-current={isActive(pathname, '/community') ? 'page' : undefined} onClick={() => setMobileOpen(false)}>社区</Link>
        <details className="mobile-nav-tools">
          <summary aria-current={isToolPath(pathname) ? 'page' : undefined}>工具</summary>
          <div className="mobile-nav-tool-links" aria-label="工具分区">
            {toolLinks.map(([label, href]) => (
              <Link key={href} href={href} aria-current={isActive(pathname, href) ? 'page' : undefined} onClick={() => setMobileOpen(false)}>{label}</Link>
            ))}
          </div>
        </details>
        <Link href="/dashboard" aria-current={isAccountPath(pathname) ? 'page' : undefined} onClick={() => setMobileOpen(false)}>我的</Link>
      </nav>
    </header>
  )
}
