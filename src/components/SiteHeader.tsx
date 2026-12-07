'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { ThemeToggle } from './ThemeToggle'

const links = [
  ['首页', '/'],
  ['FDE 学院', '/academy'],
  ['工程实践', '/engineering'],
  ['交付中心', '/delivery'],
  ['资源中心', '/resources'],
  ['社区', '/community'],
  ['机会', '/consulting'],
] as const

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
          {links.map(([label, href]) => (
            <Link key={href} href={href} aria-current={(href === '/' ? pathname === '/' : pathname.startsWith(href)) ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          <Link className="header-workspace-button" href="/dashboard">我的工作台</Link>
          <Link className="header-join-button" href="/community">加入 FDEhub <span className="material-symbols-rounded" aria-hidden="true">arrow_forward</span></Link>
          <button
            className="mobile-toggle header-icon-button"
            type="button"
            aria-label={mobileOpen ? '收起导航' : '展开导航'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
          >
            <span className="material-symbols-rounded" aria-hidden="true">{mobileOpen ? 'close' : 'menu'}</span>
          </button>
        </div>
      </div>
      <nav className={`cyber-wrap mobile-nav${mobileOpen ? ' open' : ''}`} aria-label="移动端导航">
        {links.map(([label, href]) => (
          <Link key={href} href={href} aria-current={(href === '/' ? pathname === '/' : pathname.startsWith(href)) ? 'page' : undefined} onClick={() => setMobileOpen(false)}>{label}</Link>
        ))}
        <Link href="/dashboard" onClick={() => setMobileOpen(false)}>我的工作台</Link>
      </nav>
    </header>
  )
}
