import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'
import { isSameOriginMutation } from '@/server/request-security'

export const dynamic = 'force-dynamic'

type RouteArgs = { params: Promise<{ id: string }> }
const schema = z.object({ note: z.string().trim().min(3).max(5000) })

export async function POST(request: NextRequest, { params }: RouteArgs) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } }, { status: 403 })
  }
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return NextResponse.json({ error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json.' } }, { status: 415 })
  }
  const inquiryID = Number((await params).id)
  if (!Number.isSafeInteger(inquiryID) || inquiryID <= 0) {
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
      { error: { code: 'VALIDATION_ERROR', message: 'Note must contain 3 to 5000 characters.' } },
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
    const note = await payload.create({
      collection: 'inquiry-notes',
      draft: false,
      data: { inquiry: inquiryID, note: parsed.data.note, createdBy: user.id },
      user,
      overrideAccess: false,
    })
    return NextResponse.json({ data: { id: note.id, createdAt: note.createdAt } }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: { code: 'NOTE_CREATE_FAILED', message: 'Unable to add the internal note.' } },
      { status: 503 },
    )
  }
}
