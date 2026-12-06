import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { getPayloadClient } from '@/server/get-payload'
import { createOneTimeToken, hashOneTimeToken, isValidOneTimeToken } from '@/server/tokens'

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
          { confirmationTokenHash: { equals: hashOneTimeToken(token) } },
          { confirmationTokenExpiresAt: { greater_than: new Date().toISOString() } },
          { status: { equals: 'pending' } },
        ],
      } satisfies Where,
      limit: 1,
      overrideAccess: true,
    })
    const subscriber = result.docs[0]
    if (!subscriber) {
      return NextResponse.redirect(new URL('/subscription/invalid', request.nextUrl.origin))
    }

    const unsubscribeToken = createOneTimeToken()
    const unsubscribeHash = hashOneTimeToken(unsubscribeToken)
    const unsubscribeExpiry = new Date(Date.now() + 5 * 365 * 24 * 60 * 60 * 1000).toISOString()
    await payload.update({
      collection: 'subscribers',
      id: subscriber.id,
      data: {
        status: 'active',
        confirmedAt: new Date().toISOString(),
        confirmationTokenHash: null,
        confirmationTokenExpiresAt: null,
        unsubscribeTokenHash: unsubscribeHash,
        unsubscribeTokenExpiresAt: unsubscribeExpiry,
      },
      overrideAccess: true,
    })

    const baseURL = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin
    const unsubscribeURL = new URL('/api/v1/subscriptions/unsubscribe', baseURL)
    unsubscribeURL.searchParams.set('token', unsubscribeToken)
    try {
      await payload.sendEmail({
        to: subscriber.email,
        subject: 'You are subscribed to FDEhub',
        text: [
          'Your FDEhub subscription is now active.',
          '',
          'You will receive occasional engineering insights and platform updates.',
          '',
          'Unsubscribe at any time:',
          unsubscribeURL.toString(),
        ].join('\n'),
      })
    } catch {
      console.error('Subscription welcome email failed')
    }

    return NextResponse.redirect(new URL('/subscription/confirmed', request.nextUrl.origin))
  } catch (error) {
    console.error('Subscription confirmation failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.redirect(new URL('/subscription/invalid', request.nextUrl.origin))
  }
}
