import { NextRequest } from 'next/server'
import { isSameOriginMutation } from '@/server/request-security'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { clearMemberAuthCookie, getMemberAuthorization, setMemberAuthCookie } from '@/server/member-auth-cookie'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
  }
  const authorization = getMemberAuthorization(request)
  if (!authorization || !/^JWT\s+\S+$/i.test(authorization)) {
    return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'A valid member access token is required.')
  }

  try {
    const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL
    if (!configuredOrigin && process.env.NODE_ENV === 'production') {
      return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Authentication provider URL is not configured.')
    }
    const origin = configuredOrigin || request.nextUrl.origin
    const parsedOrigin = new URL(origin)
    if (!['http:', 'https:'].includes(parsedOrigin.protocol) || (process.env.NODE_ENV === 'production' && parsedOrigin.protocol !== 'https:')) {
      return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Authentication provider URL is invalid.')
    }
    const upstreamResponse = await fetch(new URL('/api/members/refresh-token', origin), {
      method: 'POST',
      headers: { Authorization: authorization, 'Content-Type': 'application/json' },
      cache: 'no-store',
    })

    if (!upstreamResponse.ok) {
      const expired = upstreamResponse.status === 401 || upstreamResponse.status === 403
      const failure = apiFailure(
        request.headers,
        expired ? 401 : 503,
        expired ? 'AUTH_SESSION_EXPIRED' : 'SERVICE_UNAVAILABLE',
        expired
          ? 'Session expired. Please sign in again.'
          : 'Unable to refresh the session.',
      )
      return expired ? clearMemberAuthCookie(failure) : failure
    }

    const result = await upstreamResponse.json() as {
      refreshedToken?: string
      exp?: number
      user?: { id?: string | number; email?: string; displayName?: string }
    }
    if (!result.refreshedToken || !result.exp || !result.user) {
      return apiFailure(request.headers, 502, 'INTERNAL_ERROR', 'Authentication provider returned an invalid refresh response.')
    }

    const apiResponse = apiSuccess(request.headers, {
      accessToken: result.refreshedToken,
      tokenType: 'JWT',
      expiresAt: new Date(result.exp * 1000).toISOString(),
      user: {
        id: result.user.id,
        email: result.user.email,
        displayName: result.user.displayName,
      },
    })
    const maxAge = Math.max(0, result.exp - Math.floor(Date.now() / 1000))
    return setMemberAuthCookie(apiResponse, result.refreshedToken, maxAge)
  } catch (error) {
    console.error('Member token refresh failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to refresh the session.')
  }
}
