import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { PageBodyClass } from '@/components/PageBodyClass'
import './prototype-design-system.css'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'FDEhub — Forward Deployed Engineer Hub',
    template: '%s｜FDEhub',
  },
  description: '面向前沿部署工程师的知识、工程实践、实战案例、工具资源与专业协作平台。',
  applicationName: 'FDEhub',
}

export const viewport: Viewport = {
  themeColor: '#08090B',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" data-theme="dark">
      <body>
        <PageBodyClass />
        <Script id="fdehub-theme-init" strategy="beforeInteractive">
          {"try { const saved = window.localStorage.getItem('fdehub_theme'); if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved; } catch {}"}
        </Script>
        {children}
      </body>
    </html>
  )
}
