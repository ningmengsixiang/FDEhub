import type { NextRequest } from 'next/server'

/**
 * Reject cross-site browser mutations unless the request comes from an
 * explicitly trusted origin. Requests without Origin remain available to
 * non-browser API clients, but Fetch Metadata still rejects cross-site ones.
 */
export function isSameOriginMutation(
  request: Pick<NextRequest, 'headers' | 'nextUrl'>,
): boolean {
  const fetchSite = request.headers.get('sec-fetch-site')?.toLowerCase()
  const origin = request.headers.get('origin')
  if (!origin) return fetchSite !== 'cross-site'

  try {
    const receivedOrigin = new URL(origin).origin
    const defaultAllowedOrigins = new Set([request.nextUrl.origin])
    const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL
    if (configuredSiteUrl) defaultAllowedOrigins.add(new URL(configuredSiteUrl).origin)

    const explicitlyTrustedOrigins = new Set(
      (process.env.PAYLOAD_CSRF_ORIGINS || '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean)
        .map((value) => new URL(value).origin),
    )

    if (fetchSite === 'cross-site') {
      return explicitlyTrustedOrigins.has(receivedOrigin)
    }

    return defaultAllowedOrigins.has(receivedOrigin) || explicitlyTrustedOrigins.has(receivedOrigin)
  } catch {
    return false
  }
}
