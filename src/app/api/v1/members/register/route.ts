import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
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
})

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  if (origin) {
    try {
      const originHost = new URL(origin).host
      const allowedHost = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).host
      if (originHost !== request.nextUrl.host && originHost !== allowedHost) {
        return NextResponse.json(
          { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } },
          { status: 403 },
        )
      }
    } catch {
      return NextResponse.json(
        { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } },
        { status: 403 },
      )
    }
  }

  if (!request.headers.get('content-type')?.includes('application/json')) {
    return NextResponse.json(
      { error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' } },
      { status: 415 },
    )
  }

  if (!process.env.SMTP_HOST) {
    return NextResponse.json(
      { error: { code: 'EMAIL_NOT_CONFIGURED', message: 'Email verification is not configured yet.' } },
      { status: 503 },
    )
  }

  const ip = request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown-client'
  const rate = checkRateLimit('member-register:' + ip, 3, 60_000)
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'Please try again later.' } },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } },
    )
  }

  const contentLength = Number(request.headers.get('content-length') || 0)
  if (Number.isFinite(contentLength) && contentLength > 12_000) {
    return NextResponse.json(
      { error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } },
      { status: 413 },
    )
  }
  let body: unknown
  try {
    const rawBody = await request.text()
    if (rawBody.length > 12_000) {
      return NextResponse.json(
        { error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } },
        { status: 413 },
      )
    }
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
      { status: 400 },
    )
  }

  const parsed = registrationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Please review the required fields.', fields: parsed.error.flatten().fieldErrors } },
      { status: 422 },
    )
  }

  if (parsed.data.website) {
    return NextResponse.json(
      { data: { accepted: true, message: 'If this address can be registered, a verification email will be sent.' } },
      { status: 202 },
    )
  }

  try {
    const payload = await getPayloadClient()
    try {
      await payload.create({
        collection: 'members',
        overrideAccess: true, // Only after server-side schema validation and consent check.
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
      // Avoid exposing whether the email already exists.
      if (
        error &&
        typeof error === 'object' &&
        'status' in error &&
        (error.status === 409 || error.status === 400)
      ) {
        return NextResponse.json(
          { data: { accepted: true, message: 'If this address can be registered, a verification email will be sent.' } },
          { status: 202 },
        )
      }
      throw error
    }

    return NextResponse.json(
      { data: { accepted: true, message: 'A verification email has been sent if the address is eligible.' } },
      { status: 202 },
    )
  } catch (error) {
    console.error('Member registration failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.json(
      { error: { code: 'REGISTRATION_UNAVAILABLE', message: 'Registration is temporarily unavailable.' } },
      { status: 503 },
    )
  }
}
