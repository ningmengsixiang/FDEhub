import { describe, expect, it } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
import {
  clearMemberAuthCookie,
  getMemberAuthorization,
  MEMBER_AUTH_COOKIE,
  setMemberAuthCookie,
} from '../src/server/member-auth-cookie'

describe('web member auth cookie', () => {
  it('uses an explicit JWT authorization header when supplied', () => {
    const request = new NextRequest('http://localhost/api/v1/me', {
      headers: {
        authorization: 'JWT header.token.value',
        cookie: `${MEMBER_AUTH_COOKIE}=cookie.token.value`,
      },
    })
    expect(getMemberAuthorization(request)).toBe('JWT header.token.value')
  })

  it('resolves the HttpOnly member cookie into a Payload JWT authorization header', () => {
    const request = new NextRequest('http://localhost/api/v1/me', {
      headers: { cookie: `${MEMBER_AUTH_COOKIE}=cookie.token.value` },
    })
    expect(getMemberAuthorization(request)).toBe('JWT cookie.token.value')
  })

  it('returns null when the request has no member credential', () => {
    const request = new NextRequest('http://localhost/api/v1/me')
    expect(getMemberAuthorization(request)).toBeNull()
  })

  it('sets a host-only HttpOnly cookie with SameSite=Lax and a bounded lifetime', () => {
    const response = setMemberAuthCookie(NextResponse.json({ ok: true }), 'signed.jwt.value', 1800)
    const cookie = response.headers.get('set-cookie') || ''
    expect(cookie).toContain(`${MEMBER_AUTH_COOKIE}=signed.jwt.value`)
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=lax')
    expect(cookie).toContain('Path=/')
    expect(cookie).toContain('Max-Age=1800')
    expect(cookie).not.toContain('Domain=')
  })

  it('expires the local cookie after successful logout', () => {
    const response = clearMemberAuthCookie(NextResponse.json({ loggedOut: true }))
    const cookie = response.headers.get('set-cookie') || ''
    expect(cookie).toContain(`${MEMBER_AUTH_COOKIE}=`)
    expect(cookie).toContain('Max-Age=0')
    expect(cookie).toContain('Expires=Thu, 01 Jan 1970')
  })
})
