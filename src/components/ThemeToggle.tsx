'use client'

export function ThemeToggle() {
  function toggle() {
    const current = document.documentElement.dataset.theme
    const next = current === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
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
      title="切换日间或夜间主题"
    >
      <span className="material-symbols-rounded" aria-hidden="true">contrast</span>
    </button>
  )
}
