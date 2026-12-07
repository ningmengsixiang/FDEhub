'use client'

import { useEffect, useState } from 'react'

type Theme = 'dark' | 'light'

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('dark')

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
  }, [])

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    setTheme(next)
    try {
      window.localStorage.setItem('fdehub_theme', next)
    } catch {
      // Keep the theme change for this page view when browser storage is unavailable.
    }
  }

  return (
    <button
      className="header-icon-button theme-toggle"
      type="button"
      onClick={toggle}
      aria-label="切换日间或夜间主题"
      title={theme === 'dark' ? '切换到日间主题' : '切换到夜间主题'}
    >
      <span className="material-symbols-rounded" aria-hidden="true">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
    </button>
  )
}
