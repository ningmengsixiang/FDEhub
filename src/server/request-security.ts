import type { NextRequest } from 'next/server'

/**
 * Reject cross-site browser mutations and validate any supplied Origin header.
 * Requests without Origin remain supported for non-browser API clients.
 */
export function isSameOriginMutation(
  request: Pick<NextRequest, 'headers' | 'nextUrl'>,
): boolean {
  if (request.headers.get('sec-fetch-site')?.toLowerCase() === 'cross-site') {
    return false
  }

  const origin = request.headers.get('origin')
  if (!origin) return true

  try {
    const receivedOrigin = new URL(origin).origin
    const allowedOrigins = new Set([request.nextUrl.origin])
    const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL

    if (configuredSiteUrl) {
      allowedOrigins.add(new URL(configuredSiteUrl).origin)
    }

    return allowedOrigins.has(receivedOrigin)
  } catch {
    return false
  }
}
