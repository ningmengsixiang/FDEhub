import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { getPayloadClient } from '@/server/get-payload'
import { hashOneTimeToken, isValidOneTimeToken } from '@/server/tokens'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token') || ''
  if (!isValidOneTimeToken(token)) {
    return NextResponse.redirect(new URL('/subscription/invalid', request.nextUrl.origin))
  }

  try {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: 'subscribers',
      where: {
        and: [
          { unsubscribeTokenHash: { equals: hashOneTimeToken(token) } },
          { unsubscribeTokenExpiresAt: { greater_than: new Date().toISOString() } },
          { status: { equals: 'active' } },
        ],
      } satisfies Where,
      limit: 1,
      overrideAccess: true,
    })
    const subscriber = result.docs[0]
    if (!subscriber) {
      return NextResponse.redirect(new URL('/subscription/invalid', request.nextUrl.origin))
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
    return NextResponse.redirect(new URL('/subscription/unsubscribed', request.nextUrl.origin))
  } catch (error) {
    console.error('Subscription unsubscribe failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.redirect(new URL('/subscription/invalid', request.nextUrl.origin))
  }
}
