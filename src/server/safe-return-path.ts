export function getSafeReturnPath(value?: string): string {
  if (!value || !value.startsWith('/')) return '/dashboard'

  let decoded: string
  try {
    decoded = decodeURIComponent(value)
  } catch {
    return '/dashboard'
  }

  if (
    !decoded.startsWith('/') ||
    decoded.startsWith('//') ||
    decoded.includes('\\') ||
    /[\r\n]/.test(decoded)
  ) {
    return '/dashboard'
  }

  return value
}
