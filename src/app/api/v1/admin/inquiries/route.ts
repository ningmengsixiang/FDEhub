import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

const statusSchema = z.enum(['new', 'need_info', 'evaluating', 'contacted', 'closed', 'spam'])
const updateSchema = z.object({
  status: statusSchema.optional(),
  assignedTo: z.union([z.string(), z.number()]).nullable().optional(),
})

async function getAdmin(request: NextRequest) {
  const payload = await getPayloadClient()
  const auth = await payload.auth({ headers: request.headers, canSetHeaders: false })
  const user = auth.user
  if (!user || user.collection !== 'users' || !['super-admin', 'admin'].includes(String(user.role))) {
    return null
  }
  return { payload, user }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getAdmin(request)
    if (!session) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Admin access is required.' } },
        { status: 403 },
      )
    }

    const page = Math.max(1, Math.min(10000, Number(request.nextUrl.searchParams.get('page') || 1)))
    const limit = Math.max(1, Math.min(50, Number(request.nextUrl.searchParams.get('pageSize') || 20)))
    const status = request.nextUrl.searchParams.get('status')
    const where = status && statusSchema.safeParse(status).success
      ? { status: { equals: status } }
      : undefined

    const result = await session.payload.find({
      collection: 'inquiries',
      where,
      page,
      limit,
      sort: '-createdAt',
      depth: 1,
      user: session.user,
      overrideAccess: false,
    })

    return NextResponse.json({
      data: result.docs,
      pagination: { page: result.page, pageSize: result.limit, total: result.totalDocs, totalPages: result.totalPages },
    })
  } catch {
    return NextResponse.json(
      { error: { code: 'INQUIRIES_UNAVAILABLE', message: 'Inquiry records are temporarily unavailable.' } },
      { status: 503 },
    )
  }
}
