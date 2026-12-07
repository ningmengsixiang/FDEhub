'use client'

import { useEffect } from 'react'

/** Apply the prototype's route-specific body selectors after client mount. */
export function PageBodyClass() {
  useEffect(() => {
    const home = window.location.pathname === '/'
    document.body.classList.toggle('cyber-home', home)
    document.body.classList.toggle('cyber-page', !home)
    document.body.dataset.appReady = 'true'
  }, [])

  return null
}
