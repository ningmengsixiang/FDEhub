import { NextRequest } from 'next/server'
import { isSameOriginMutation } from '@/server/request-security'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { clearMemberAuthCookie, getMemberAuthorization } from '@/server/member-auth-cookie'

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
    const response = await fetch(new URL('/api/members/logout?allSessions=false', origin), {
      method: 'POST',
      headers: { Authorization: authorization, 'Content-Type': 'application/json' },
      cache: 'no-store',
    })

    if (!response.ok) {
      const failure = apiFailure(
        request.headers,
        response.status === 401 || response.status === 403 ? 401 : 503,
        response.status === 401 || response.status === 403 ? 'AUTH_SESSION_EXPIRED' : 'SERVICE_UNAVAILABLE',
        response.status === 401 || response.status === 403
          ? 'Session is already expired or revoked.'
          : 'Unable to end the session.',
      )
      return response.status === 401 || response.status === 403 ? clearMemberAuthCookie(failure) : failure
    }

    return clearMemberAuthCookie(apiSuccess(request.headers, { loggedOut: true }))
  } catch (error) {
    console.error('Member logout failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to end the session.')
  }
}
