import { afterEach, describe, expect, it } from 'vitest'
import { NextRequest } from 'next/server'
import { isSameOriginMutation } from '@/server/request-security'

const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL
const originalTrustedOrigins = process.env.PAYLOAD_CSRF_ORIGINS

afterEach(() => {
  if (originalSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL
  else process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl
  if (originalTrustedOrigins === undefined) delete process.env.PAYLOAD_CSRF_ORIGINS
  else process.env.PAYLOAD_CSRF_ORIGINS = originalTrustedOrigins
})

describe('isSameOriginMutation', () => {
  it('allows a same-origin request', () => {
    const request = new NextRequest('https://fdehub.example/api/v1/community/posts', {
      headers: { origin: 'https://fdehub.example' },
    })
    expect(isSameOriginMutation(request)).toBe(true)
  })

  it('rejects an untrusted cross-site Fetch Metadata request', () => {
    const request = new NextRequest('https://fdehub.example/api/v1/community/posts', {
      headers: {
        origin: 'https://fdehub.example',
        'sec-fetch-site': 'cross-site',
      },
    })
    expect(isSameOriginMutation(request)).toBe(false)
  })

  it('allows an explicitly trusted cross-site origin', () => {
    process.env.PAYLOAD_CSRF_ORIGINS = 'https://trusted-frontend.example'
    const request = new NextRequest('https://fdehub.example/api/v1/community/posts', {
      headers: {
        origin: 'https://trusted-frontend.example',
        'sec-fetch-site': 'cross-site',
      },
    })
    expect(isSameOriginMutation(request)).toBe(true)
  })

  it('rejects an origin with a different scheme or port', () => {
    const request = new NextRequest('https://fdehub.example/api/v1/community/posts', {
      headers: { origin: 'http://fdehub.example' },
    })
    expect(isSameOriginMutation(request)).toBe(false)
  })

  it('allows the configured public site origin on a preview host', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://fdehub.example'
    const request = new NextRequest('https://fdehub-preview.example/api/v1/community/posts', {
      headers: { origin: 'https://fdehub.example' },
    })
    expect(isSameOriginMutation(request)).toBe(true)
  })

  it('rejects malformed or unrelated origins', () => {
    const request = new NextRequest('https://fdehub.example/api/v1/community/posts', {
      headers: { origin: 'null' },
    })
    expect(isSameOriginMutation(request)).toBe(false)
  })

  it('keeps supporting non-browser API clients without Origin', () => {
    const request = new NextRequest('https://fdehub.example/api/v1/community/posts')
    expect(isSameOriginMutation(request)).toBe(true)
  })

  it('rejects cross-site requests when Origin is missing', () => {
    const request = new NextRequest('https://fdehub.example/api/v1/community/posts', {
      headers: { 'sec-fetch-site': 'cross-site' },
    })
    expect(isSameOriginMutation(request)).toBe(false)
  })
})
