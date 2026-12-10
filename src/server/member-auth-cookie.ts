import type { NextRequest, NextResponse } from 'next/server'

export const MEMBER_AUTH_COOKIE = 'fdehub-member-token'
export const DEFAULT_MEMBER_TOKEN_MAX_AGE = 7 * 24 * 60 * 60

export function getMemberAuthorization(request: NextRequest): string | null {
  const authorization = request.headers.get('authorization')
  if (authorization) return authorization

  const token = request.cookies.get(MEMBER_AUTH_COOKIE)?.value
  return token && !/\s/.test(token) ? `JWT ${token}` : null
}

export function setMemberAuthCookie<T extends NextResponse>(
  response: T,
  token: string,
  maxAge = DEFAULT_MEMBER_TOKEN_MAX_AGE,
): T {
  response.cookies.set(MEMBER_AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: Math.max(0, Math.floor(maxAge)),
  })
  return response
}

export function clearMemberAuthCookie<T extends NextResponse>(response: T): T {
  response.cookies.set(MEMBER_AUTH_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  })
  return response
}
