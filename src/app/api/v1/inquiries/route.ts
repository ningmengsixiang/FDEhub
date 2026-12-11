import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'
import { getActiveMember } from '@/server/member-session'
import { checkRateLimit } from '@/server/rate-limit'

export const dynamic = 'force-dynamic'

const inquirySchema = z
  .object({
    serviceType: z.enum([
      'career',
      'architecture',
      'ai_deployment',
      'enterprise_ai',
      'other',
    ]),
    description: z.string().trim().min(10).max(5000),
    contactEmail: z.string().trim().email().max(254).optional().or(z.literal('')),
    contactPhone: z.string().trim().min(6).max(40).optional().or(z.literal('')),
    displayName: z.string().trim().max(100).optional(),
    company: z.string().trim().max(160).optional(),
    industry: z.string().trim().max(120).optional(),
    consent: z.literal(true),
    website: z.string().max(2000).optional(), // honeypot field must be empty
  })
  .refine(
    (value) => Boolean(value.contactEmail || value.contactPhone),
    { message: 'At least one contact method is required.', path: ['contactEmail'] },
  )

function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const originHost = new URL(origin).host
    const configuredHost = new URL(
      process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin,
    ).host
    return originHost === request.nextUrl.host || originHost === configuredHost
  } catch {
    return false
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json(
      { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } },
      { status: 403 },
    )
  }

  const contentType = request.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    return NextResponse.json(
      { error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' } },
      { status: 415 },
    )
  }

  const contentLength = Number(request.headers.get('content-length') || 0)
  if (Number.isFinite(contentLength) && contentLength > 16_000) {
    return NextResponse.json(
      { error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } },
      { status: 413 },
    )
  }

  const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const clientIP =
    request.headers.get('x-real-ip') ||
    forwardedFor ||
    'unknown-client'
  const max = Number(process.env.INQUIRY_RATE_LIMIT_MAX || 5)
  const windowMs = Number(process.env.INQUIRY_RATE_LIMIT_WINDOW_MS || 60_000)
  const rate = await checkRateLimit('inquiry:' + clientIP, max, windowMs)

  if (rate.unavailable) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMIT_UNAVAILABLE', message: 'Unable to accept requests right now.' } },
      { status: 503 },
    )
  }
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } },
      {
        status: 429,
        headers: { 'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)) },
      },
    )
  }

  let body: unknown
  try {
    const rawBody = await request.text()
    if (rawBody.length > 16_000) {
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

  const parsed = inquirySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Please review the required fields.',
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 422 },
    )
  }

  // Honeypot submissions receive a neutral acknowledgement and are not persisted.
  if (parsed.data.website) {
    return NextResponse.json(
      { data: { accepted: true, message: 'Your request has been received.' } },
      { status: 202 },
    )
  }

  try {
    const payload = await getPayloadClient()
    const memberSession = await getActiveMember(request).catch(() => null)
    const inquiry = await payload.create({
      collection: 'inquiries',
      draft: false,
      overrideAccess: true, // Trusted server endpoint; input is schema-validated above.
      data: {
        inquiryNo: `FDE-${new Date().getUTCFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`,
        ...(memberSession ? { member: memberSession.user.id } : {}),
        serviceType: parsed.data.serviceType,
        description: parsed.data.description,
        contactEmail: parsed.data.contactEmail || undefined,
        contactPhone: parsed.data.contactPhone || undefined,
        displayName: parsed.data.displayName || undefined,
        company: parsed.data.company || undefined,
        industry: parsed.data.industry || undefined,
        consentAt: new Date().toISOString(),
        consentTextVersion: 'v1.0',
        source: 'website',
      },
    })

    if (process.env.SMTP_HOST && process.env.INQUIRY_NOTIFICATION_EMAIL) {
      try {
        await payload.sendEmail({
          to: process.env.INQUIRY_NOTIFICATION_EMAIL,
          subject: `New FDEhub inquiry: ${inquiry.inquiryNo}`,
          text: [
            `Inquiry: ${inquiry.inquiryNo}`,
            `Service: ${inquiry.serviceType}`,
            `Name: ${inquiry.displayName || '(not provided)'}`,
            `Email: ${inquiry.contactEmail || '(not provided)'}`,
            `Phone: ${inquiry.contactPhone || '(not provided)'}`,
            '',
            inquiry.description,
          ].join('\n'),
        })
      } catch {
        // Do not fail a successfully created inquiry because notification delivery failed.
        console.error('Inquiry notification delivery failed', { inquiryNo: inquiry.inquiryNo })
      }
    }

    return NextResponse.json(
      {
        data: {
          inquiryNo: inquiry.inquiryNo,
          status: inquiry.status,
          message: 'Your request has been received.',
        },
      },
      { status: 201 },
    )
  } catch (error) {
    console.error('Inquiry creation failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.json(
      { error: { code: 'INQUIRY_UNAVAILABLE', message: 'Unable to submit your request right now.' } },
      { status: 503 },
    )
  }
}
