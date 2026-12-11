import { NextRequest } from 'next/server'
import { isSameOriginMutation } from '@/server/request-security'
import { z } from 'zod'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getPayloadClient } from '@/server/get-payload'
import { checkRateLimit } from '@/server/rate-limit'

export const dynamic = 'force-dynamic'

const verifySchema = z.object({
  token: z.string().trim().min(32).max(256),
}).strict()

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
  }
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return apiFailure(request.headers, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.')
  }

  const ip = request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown-client'
  const rate = await checkRateLimit('member-verify-email:' + ip, 10, 60_000)
  if (rate.unavailable) {
    return apiFailure(request.headers, 503, 'RATE_LIMIT_UNAVAILABLE', 'Email verification is temporarily unavailable.')
  }
  if (!rate.allowed) {
    return apiFailure(
      request.headers,
      429,
      'AUTH_RATE_LIMITED',
      'Too many verification attempts. Please try again later.',
      undefined,
      { 'Retry-After': String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))) },
    )
  }

  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 4_000) {
      return apiFailure(request.headers, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.')
    }
    body = JSON.parse(raw)
  } catch {
    return apiFailure(request.headers, 400, 'INVALID_JSON', 'Request body must be valid JSON.')
  }

  const parsed = verifySchema.safeParse(body)
  if (!parsed.success) {
    return apiFailure(
      request.headers,
      422,
      'VALIDATION_ERROR',
      'Verification token is invalid.',
      parsed.error.flatten().fieldErrors,
    )
  }

  try {
    const payload = await getPayloadClient()
    await payload.verifyEmail({
      collection: 'members',
      token: parsed.data.token,
    })
    return apiSuccess(request.headers, { verified: true })
  } catch {
    // Do not expose whether a token belongs to an existing account.
    return apiFailure(request.headers, 400, 'AUTH_VERIFICATION_INVALID', 'Verification link is invalid or expired.')
  }
}
