import { NextRequest } from 'next/server'
import { isSameOriginMutation } from '@/server/request-security'
import { z } from 'zod'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getPayloadClient } from '@/server/get-payload'
import { checkRateLimit } from '@/server/rate-limit'
import { DEFAULT_MEMBER_TOKEN_MAX_AGE, setMemberAuthCookie } from '@/server/member-auth-cookie'

export const dynamic = 'force-dynamic'

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
})

function getClientIP(request: NextRequest): string {
  return (
    request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown-client'
  )
}

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
  }
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return apiFailure(request.headers, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.')
  }

  const contentLength = Number(request.headers.get('content-length') || 0)
  if (Number.isFinite(contentLength) && contentLength > 8_000) {
    return apiFailure(request.headers, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.')
  }

  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 8_000) {
      return apiFailure(request.headers, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.')
    }
    body = JSON.parse(raw)
  } catch {
    return apiFailure(request.headers, 400, 'INVALID_JSON', 'Request body must be valid JSON.')
  }

  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return apiFailure(
      request.headers,
      422,
      'VALIDATION_ERROR',
      'Email or password format is invalid.',
      parsed.error.flatten().fieldErrors,
    )
  }

  const ip = getClientIP(request)
  const [ipLimit, emailLimit] = await Promise.all([
    checkRateLimit('member-login:ip:' + ip, 10, 60_000),
    checkRateLimit('member-login:email:' + parsed.data.email, 5, 15 * 60_000),
  ])
  if (ipLimit.unavailable || emailLimit.unavailable) {
    return apiFailure(request.headers, 503, 'RATE_LIMIT_UNAVAILABLE', 'Login is temporarily unavailable.')
  }
  if (!ipLimit.allowed || !emailLimit.allowed) {
    const resetAt = Math.max(ipLimit.resetAt, emailLimit.resetAt)
    return apiFailure(
      request.headers,
      429,
      'AUTH_RATE_LIMITED',
      'Too many login attempts. Please try again later.',
      undefined,
      { 'Retry-After': String(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))) },
    )
  }

  try {
    const payload = await getPayloadClient()
    const result = await payload.login({
      collection: 'members',
      overrideAccess: false,
      data: {
        email: parsed.data.email,
        password: parsed.data.password,
      },
    })

    if (!result.user || result.user.collection !== 'members' || !result.token) {
      return apiFailure(request.headers, 401, 'AUTH_INVALID_CREDENTIALS', 'Email or password is incorrect.')
    }

    if ('status' in result.user && result.user.status !== 'active') {
      return apiFailure(request.headers, 403, 'AUTH_ACCOUNT_SUSPENDED', 'This account is currently unavailable.')
    }

    const response = apiSuccess(
      request.headers,
      {
        accessToken: result.token,
        tokenType: 'JWT',
        expiresAt: result.exp ? new Date(result.exp * 1000).toISOString() : null,
        user: {
          id: result.user.id,
          email: result.user.email,
          displayName: 'displayName' in result.user ? result.user.displayName : undefined,
          jobTitle: 'jobTitle' in result.user ? result.user.jobTitle : undefined,
          avatar: 'avatar' in result.user ? result.user.avatar : undefined,
        },
      },
    )
    const maxAge = result.exp
      ? Math.max(0, result.exp - Math.floor(Date.now() / 1000))
      : DEFAULT_MEMBER_TOKEN_MAX_AGE
    return setMemberAuthCookie(response, result.token, maxAge)
  } catch (error) {
    // Authentication failures are deliberately indistinguishable to prevent account enumeration.
    if (
      error &&
      typeof error === 'object' &&
      'status' in error &&
      (error.status === 401 || error.status === 403)
    ) {
      return apiFailure(request.headers, 401, 'AUTH_INVALID_CREDENTIALS', 'Email or password is incorrect.')
    }

    console.error('Member login failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Login is temporarily unavailable.')
  }
}
