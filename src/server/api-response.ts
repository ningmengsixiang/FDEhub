import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'

export type ApiErrorCode =
  | 'AUTH_REQUIRED'
  | 'AUTH_INVALID_CREDENTIALS'
  | 'AUTH_ACCOUNT_SUSPENDED'
  | 'AUTH_RATE_LIMITED'
  | 'VALIDATION_ERROR'
  | 'INVALID_JSON'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'PAYLOAD_TOO_LARGE'
  | 'ORIGIN_NOT_ALLOWED'
  | 'RESOURCE_NOT_FOUND'
  | 'FORBIDDEN'
  | 'INTERNAL_ERROR'
  | 'SERVICE_UNAVAILABLE'

export function getRequestId(headers: Headers): string {
  const supplied = headers.get('x-request-id')?.trim()
  if (supplied && /^[A-Za-z0-9._:-]{1,80}$/.test(supplied)) return supplied
  return randomUUID()
}

export function apiSuccess<T>(
  headers: Headers,
  data: T,
  status = 200,
  meta: Record<string, unknown> = {},
) {
  const requestId = getRequestId(headers)
  return NextResponse.json(
    { data, meta: { requestId, ...meta } },
    { status, headers: { 'X-Request-ID': requestId } },
  )
}

export function apiFailure(
  headers: Headers,
  status: number,
  code: ApiErrorCode | string,
  message: string,
  fields?: Record<string, unknown>,
  extraHeaders: Record<string, string> = {},
) {
  const requestId = getRequestId(headers)
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(fields ? { fields } : {}),
        requestId,
      },
    },
    {
      status,
      headers: { 'X-Request-ID': requestId, ...extraHeaders },
    },
  )
}
