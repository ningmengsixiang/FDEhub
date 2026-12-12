import { NextRequest } from 'next/server'
import { z } from 'zod'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getPayloadClient } from '@/server/get-payload'
import { checkRateLimit } from '@/server/rate-limit'
import { isSameOriginMutation } from '@/server/request-security'

export const dynamic = 'force-dynamic'

const requestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
}).strict()

const genericResponse = (headers: Headers) => apiSuccess(
  headers,
  {
    accepted: true,
    message: '如果该邮箱已注册且符合条件，系统会发送一封密码重置邮件。',
  },
  202,
)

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

  if (!process.env.SMTP_HOST) {
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Password recovery is temporarily unavailable.')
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

  const parsed = requestSchema.safeParse(body)
  if (!parsed.success) {
    return apiFailure(
      request.headers,
      422,
      'VALIDATION_ERROR',
      'Please enter a valid email address.',
      parsed.error.flatten().fieldErrors,
    )
  }

  const rate = await checkRateLimit('member-password-reset-request:ip:' + getClientIP(request), 5, 15 * 60_000)
  if (rate.unavailable) {
    return apiFailure(request.headers, 503, 'RATE_LIMIT_UNAVAILABLE', 'Password recovery is temporarily unavailable.')
  }
  if (!rate.allowed) {
    return apiFailure(
      request.headers,
      429,
      'AUTH_RATE_LIMITED',
      'Too many password recovery requests. Please try again later.',
      undefined,
      { 'Retry-After': String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))) },
    )
  }

  try {
    const payload = await getPayloadClient()
    await payload.forgotPassword({
      collection: 'members',
      data: { email: parsed.data.email },
    })
  } catch (error) {
    // Keep the response indistinguishable for existing and non-existing accounts.
    console.error('Member password recovery request failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
  }

  return genericResponse(request.headers)
}
