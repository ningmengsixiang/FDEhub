import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'
import { isSameOriginMutation } from '@/server/request-security'

export const dynamic = 'force-dynamic'

type RouteArgs = { params: Promise<{ id: string }> }

const schema = z.object({
  status: z.enum(['new', 'need_info', 'evaluating', 'contacted', 'closed', 'spam']).optional(),
  assignedTo: z.union([z.string(), z.number()]).nullable().optional(),
}).refine((data) => Object.keys(data).length > 0)

export async function PATCH(request: NextRequest, { params }: RouteArgs) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } }, { status: 403 })
  }
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return NextResponse.json({ error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' } }, { status: 415 })
  }
  const { id } = await params
  if (!id || id.length > 80) {
    return NextResponse.json(
      { error: { code: 'INVALID_ID', message: 'Inquiry ID is invalid.' } },
      { status: 400 },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
      { status: 400 },
    )
  }
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Inquiry update is invalid.' } },
      { status: 422 },
    )
  }

  try {
    const payload = await getPayloadClient()
    const auth = await payload.auth({ headers: request.headers, canSetHeaders: false })
    const user = auth.user
    if (!user || user.collection !== 'users' || !['super-admin', 'admin'].includes(String(user.role))) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Admin access is required.' } },
        { status: 403 },
      )
    }

    const data: Record<string, unknown> = { ...parsed.data }
    if (parsed.data.status === 'closed') data.closedAt = new Date().toISOString()
    if (parsed.data.status && parsed.data.status !== 'closed') data.closedAt = null

    const updated = await payload.update({
      collection: 'inquiries',
      id,
      data,
      user,
      overrideAccess: false,
    })

    return NextResponse.json({ data: updated })
  } catch {
    return NextResponse.json(
      { error: { code: 'INQUIRY_UPDATE_FAILED', message: 'Unable to update inquiry.' } },
      { status: 503 },
    )
  }
}
