import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import type { Where } from 'payload'
import { getPayloadClient } from '@/server/get-payload'
import { checkRateLimit } from '@/server/rate-limit'
import { createOneTimeToken, hashOneTimeToken } from '@/server/tokens'

export const dynamic = 'force-dynamic'

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  consent: z.literal(true),
})

function originAllowed(request: NextRequest): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const host = new URL(origin).host
    const allowed = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).host
    return host === request.nextUrl.host || host === allowed
  } catch {
    return false
  }
}

export async function POST(request: NextRequest) {
  if (!originAllowed(request)) {
    return NextResponse.json(
      { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } },
      { status: 403 },
    )
  }
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return NextResponse.json(
      { error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' } },
      { status: 415 },
    )
  }
  if (!process.env.SMTP_HOST) {
    return NextResponse.json(
      { error: { code: 'EMAIL_NOT_CONFIGURED', message: 'Email subscription is not configured.' } },
      { status: 503 },
    )
  }

  const ip = request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown-client'
  const rate = await checkRateLimit('subscription:' + ip, 5, 60_000)
  if (rate.unavailable) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMIT_UNAVAILABLE', message: 'Subscription is temporarily unavailable.' } },
      { status: 503 },
    )
  }
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'Please try again later.' } },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } },
    )
  }

  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 8_000) {
      return NextResponse.json(
        { error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } },
        { status: 413 },
      )
    }
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
      { status: 400 },
    )
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Please enter a valid email and confirm consent.' } },
      { status: 422 },
    )
  }

  try {
    const payload = await getPayloadClient()
    const current = await payload.find({
      collection: 'subscribers',
      where: { email: { equals: parsed.data.email } } satisfies Where,
      limit: 1,
      overrideAccess: true,
    })
    const existing = current.docs[0]

    if (existing?.status === 'active') {
      return NextResponse.json(
        { data: { accepted: true, message: 'If this address is eligible, you will receive an email with next steps.' } },
        { status: 202 },
      )
    }

    const token = createOneTimeToken()
    const baseURL = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin
    const confirmationURL = new URL('/subscription/confirm', baseURL)
    confirmationURL.searchParams.set('token', token)
    const tokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

    const data = {
      email: parsed.data.email,
      status: 'pending' as const,
      confirmationTokenHash: hashOneTimeToken(token),
      confirmationTokenExpiresAt: tokenExpiresAt,
      unsubscribeTokenHash: null,
      unsubscribeTokenExpiresAt: null,
      confirmedAt: null,
      unsubscribedAt: null,
      consentTextVersion: 'v1.0',
      consentAt: new Date().toISOString(),
    }

    if (existing) {
      await payload.update({
        collection: 'subscribers',
        id: existing.id,
        data,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'subscribers',
        data,
        overrideAccess: true,
      })
    }

    try {
      await payload.sendEmail({
        to: parsed.data.email,
        subject: 'Confirm your FDEhub subscription',
        text: [
          'Thanks for subscribing to FDEhub updates.',
          '',
          'Confirm your email within 24 hours using this link:',
          confirmationURL.toString(),
          '',
          'If you did not request this, you can ignore this email.',
        ].join('\n'),
      })
    } catch {
      console.error('Subscription confirmation email failed')
      return NextResponse.json(
        { error: { code: 'EMAIL_DELIVERY_FAILED', message: 'We could not send the confirmation email. Please try again later.' } },
        { status: 503 },
      )
    }

    return NextResponse.json(
      { data: { accepted: true, message: 'If this address is eligible, you will receive an email with next steps.' } },
      { status: 202 },
    )
  } catch (error) {
    console.error('Subscription request failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.json(
      { error: { code: 'SUBSCRIPTION_UNAVAILABLE', message: 'Unable to process your subscription right now.' } },
      { status: 503 },
    )
  }
}
