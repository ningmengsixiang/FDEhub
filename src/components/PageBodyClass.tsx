'use client'

import { usePathname } from 'next/navigation'
import { useLayoutEffect } from 'react'

/** Keep prototype-specific page selectors in sync with the active App Router route. */
export function PageBodyClass() {
  const pathname = usePathname()

  useLayoutEffect(() => {
    document.body.classList.toggle('cyber-home', pathname === '/')
    document.body.classList.toggle('cyber-page', pathname !== '/')
    document.body.dataset.appReady = 'true'
  }, [pathname])

  return null
}
