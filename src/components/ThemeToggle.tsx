'use client'

import { useEffect, useState } from 'react'

type Theme = 'dark' | 'light'

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('dark')

  useEffect(() => {
    let initial: Theme = 'dark'
    try {
      const saved = window.localStorage.getItem('fdehub_theme')
      if (saved === 'light' || saved === 'dark') initial = saved
    } catch {
      // Storage can be disabled; keep the default theme.
    }
    document.documentElement.dataset.theme = initial
    setTheme(initial)
  }, [])

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    setTheme(next)
    try {
      window.localStorage.setItem('fdehub_theme', next)
    } catch {
      // The visual theme still changes for this page view.
    }
  }

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? '切换到日间主题' : '切换到夜间主题'}
      title={theme === 'dark' ? '日间模式' : '夜间模式'}
    >
      <span className="material-symbols-rounded" aria-hidden="true">
        {theme === 'dark' ? 'light_mode' : 'dark_mode'}
      </span>
    </button>
  )
}
