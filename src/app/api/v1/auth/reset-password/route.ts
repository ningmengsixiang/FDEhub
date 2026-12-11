import { NextRequest } from 'next/server'
import { z } from 'zod'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getPayloadClient } from '@/server/get-payload'
import { checkRateLimit } from '@/server/rate-limit'
import { isSameOriginMutation } from '@/server/request-security'
import {
  DEFAULT_MEMBER_TOKEN_MAX_AGE,
  setMemberAuthCookie,
} from '@/server/member-auth-cookie'

export const dynamic = 'force-dynamic'

const resetSchema = z.object({
  token: z.string().min(20).max(4096),
  password: z.string().min(12).max(128),
}).strict()

type ResetUser = {
  id: string | number
  email?: string
  displayName?: string
  status?: string
}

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

  const parsed = resetSchema.safeParse(body)
  if (!parsed.success) {
    return apiFailure(
      request.headers,
      422,
      'VALIDATION_ERROR',
      'Reset token or password format is invalid.',
      parsed.error.flatten().fieldErrors,
    )
  }

  const rate = await checkRateLimit('member-password-reset-confirm:ip:' + getClientIP(request), 10, 15 * 60_000)
  if (rate.unavailable) {
    return apiFailure(request.headers, 503, 'RATE_LIMIT_UNAVAILABLE', 'Password reset is temporarily unavailable.')
  }
  if (!rate.allowed) {
    return apiFailure(
      request.headers,
      429,
      'AUTH_RATE_LIMITED',
      'Too many password reset attempts. Please try again later.',
      undefined,
      { 'Retry-After': String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))) },
    )
  }

  try {
    const payload = await getPayloadClient()
    const result = await payload.resetPassword({
      collection: 'members',
      overrideAccess: true,
      data: {
        token: parsed.data.token,
        password: parsed.data.password,
      },
    })
    const user = result.user as unknown as ResetUser

    if ('status' in user && user.status && user.status !== 'active') {
      return apiFailure(request.headers, 403, 'AUTH_ACCOUNT_SUSPENDED', 'This account is currently unavailable.')
    }

    const token = result.token
    if (!token || !user.id) {
      return apiFailure(request.headers, 400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired. Please request a new one.')
    }

    const response = apiSuccess(
      request.headers,
      {
        accepted: true,
        message: '密码已重置。',
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
        },
      },
    )
    const expiresAt = 'exp' in result && typeof result.exp === 'number'
      ? result.exp
      : undefined
    const maxAge = expiresAt
      ? Math.max(0, expiresAt - Math.floor(Date.now() / 1000))
      : DEFAULT_MEMBER_TOKEN_MAX_AGE

    return setMemberAuthCookie(response, token, maxAge)
  } catch (error) {
    const status = error && typeof error === 'object' && 'status' in error
      ? Number(error.status)
      : 0
    if ([400, 401, 404].includes(status)) {
      return apiFailure(request.headers, 400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired. Please request a new one.')
    }

    console.error('Member password reset failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Password reset is temporarily unavailable.')
  }
}
