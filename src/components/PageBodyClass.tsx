'use client'

import { usePathname } from 'next/navigation'
import { useLayoutEffect } from 'react'

/** Keep the prototype's body-level selectors synchronized with App Router navigation. */
export function PageBodyClass() {
  const pathname = usePathname()

  useLayoutEffect(() => {
    const home = pathname === '/'
    document.body.classList.toggle('cyber-home', home)
    document.body.classList.toggle('cyber-page', !home)
    document.body.dataset.appReady = 'true'
  }, [pathname])

  return null
}
