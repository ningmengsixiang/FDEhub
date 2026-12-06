'use client'

export function ThemeToggle() {
  function toggle() {
    const current = document.documentElement.dataset.theme
    const next = current === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      window.localStorage.setItem('fdehub_theme', next)
    } catch {
      // The theme still changes for this page view when storage is disabled.
    }
  }

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggle}
      aria-label="切换日间或夜间主题"
      title="切换主题"
    >
      <span className="material-symbols-rounded" aria-hidden="true">contrast</span>
    </button>
  )
}
