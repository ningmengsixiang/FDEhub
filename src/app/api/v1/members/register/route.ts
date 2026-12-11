import { NextRequest } from 'next/server'
import { z } from 'zod'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getPayloadClient } from '@/server/get-payload'
import { checkRateLimit } from '@/server/rate-limit'

export const dynamic = 'force-dynamic'

const registrationSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(2).max(80),
  jobTitle: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(600).optional(),
  focusAreas: z
    .array(z.enum(['agent', 'integration', 'rag', 'production', 'career']))
    .max(5)
    .optional(),
  acceptedTerms: z.literal(true),
  website: z.string().max(2000).optional(),
}).strict()

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  if (origin) {
    try {
      const originHost = new URL(origin).host
      const allowedHost = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).host
      if (originHost !== request.nextUrl.host && originHost !== allowedHost) {
        return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
      }
    } catch {
      return apiFailure(request.headers, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed.')
    }
  }

  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return apiFailure(request.headers, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.')
  }

  if (!process.env.SMTP_HOST) {
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Email verification is not configured.')
  }

  const ip = request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown-client'
  const rate = await checkRateLimit('member-register:' + ip, 3, 60_000)
  if (rate.unavailable) {
    return apiFailure(request.headers, 503, 'RATE_LIMIT_UNAVAILABLE', 'Registration is temporarily unavailable.')
  }
  if (!rate.allowed) {
    return apiFailure(
      request.headers,
      429,
      'AUTH_RATE_LIMITED',
      'Please try again later.',
      undefined,
      { 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) },
    )
  }

  let body: unknown
  try {
    const rawBody = await request.text()
    if (rawBody.length > 12_000) {
      return apiFailure(request.headers, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.')
    }
    body = JSON.parse(rawBody)
  } catch {
    return apiFailure(request.headers, 400, 'INVALID_JSON', 'Request body must be valid JSON.')
  }

  const parsed = registrationSchema.safeParse(body)
  if (!parsed.success) {
    return apiFailure(
      request.headers,
      422,
      'VALIDATION_ERROR',
      'Please review the required fields.',
      parsed.error.flatten().fieldErrors,
    )
  }

  if (parsed.data.website) {
    return apiSuccess(
      request.headers,
      { accepted: true, message: 'If this address can be registered, a verification email will be sent.' },
      202,
    )
  }

  try {
    const payload = await getPayloadClient()
    try {
      await payload.create({
        collection: 'members',
        overrideAccess: true,
        data: {
          email: parsed.data.email,
          password: parsed.data.password,
          displayName: parsed.data.displayName,
          jobTitle: parsed.data.jobTitle,
          bio: parsed.data.bio,
          focusAreas: parsed.data.focusAreas,
        },
      })
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'status' in error &&
        (error.status === 409 || error.status === 400)
      ) {
        return apiSuccess(
          request.headers,
          { accepted: true, message: 'If this address can be registered, a verification email will be sent.' },
          202,
        )
      }
      throw error
    }

    return apiSuccess(
      request.headers,
      { accepted: true, message: 'A verification email has been sent if the address is eligible.' },
      202,
    )
  } catch (error) {
    console.error('Member registration failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Registration is temporarily unavailable.')
  }
}
