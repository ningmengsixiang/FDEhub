import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'
import { hashOneTimeToken } from '@/server/tokens'

export const dynamic = 'force-dynamic'

const schema = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/i) })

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

  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 2_000) {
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
      { error: { code: 'INVALID_TOKEN', message: 'The unsubscribe link is invalid or expired.' } },
      { status: 422 },
    )
  }

  try {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: 'subscribers',
      where: {
        and: [
          { unsubscribeTokenHash: { equals: hashOneTimeToken(parsed.data.token) } },
          { unsubscribeTokenExpiresAt: { greater_than: new Date().toISOString() } },
          { status: { equals: 'active' } },
        ],
      } satisfies Where,
      limit: 1,
      overrideAccess: true,
    })
    const subscriber = result.docs[0]
    if (!subscriber) {
      return NextResponse.json(
        { error: { code: 'INVALID_TOKEN', message: 'The unsubscribe link is invalid or expired.' } },
        { status: 410 },
      )
    }

    await payload.update({
      collection: 'subscribers',
      id: subscriber.id,
      data: {
        status: 'unsubscribed',
        unsubscribedAt: new Date().toISOString(),
        unsubscribeTokenHash: null,
        unsubscribeTokenExpiresAt: null,
      },
      overrideAccess: true,
    })

    return NextResponse.json({
      data: { unsubscribed: true, message: 'You have been unsubscribed from FDEhub updates.' },
    })
  } catch (error) {
    console.error('Subscription unsubscribe failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.json(
      { error: { code: 'UNSUBSCRIBE_UNAVAILABLE', message: 'Unable to process the unsubscribe request.' } },
      { status: 503 },
    )
  }
}
