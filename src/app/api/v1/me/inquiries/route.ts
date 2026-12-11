import { NextRequest } from 'next/server'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getActiveMember } from '@/server/member-session'

export const dynamic = 'force-dynamic'

const publicStatus = {
  new: { status: 'new', label: '已提交' },
  need_info: { status: 'need_info', label: '需要补充信息' },
  evaluating: { status: 'evaluating', label: '评估中' },
  contacted: { status: 'contacted', label: '已联系' },
  closed: { status: 'closed', label: '已结束' },
  spam: { status: 'closed', label: '已结束' },
} as const

export async function GET(request: NextRequest) {
  const session = await getActiveMember(request).catch(() => null)
  if (!session) return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with an active member account.')

  try {
    const rawLimit = Number(request.nextUrl.searchParams.get('limit') || 30)
    const limit = Number.isSafeInteger(rawLimit) ? Math.max(1, Math.min(50, rawLimit)) : 30
    const result = await session.payload.find({
      collection: 'inquiries',
      where: { member: { equals: session.user.id } },
      sort: '-createdAt',
      page: 1,
      limit,
      depth: 0,
      overrideAccess: true,
    })

    return apiSuccess(request.headers, {
      items: result.docs.map((inquiry) => {
        const rawStatus = String(inquiry.status || 'new')
        const status = Object.hasOwn(publicStatus, rawStatus)
          ? publicStatus[rawStatus as keyof typeof publicStatus]
          : publicStatus.new
        return {
          id: inquiry.id,
          inquiryNo: inquiry.inquiryNo,
          serviceType: inquiry.serviceType,
          description: inquiry.description,
          contactEmail: inquiry.contactEmail || null,
          contactPhone: inquiry.contactPhone || null,
          displayName: inquiry.displayName || null,
          company: inquiry.company || null,
          industry: inquiry.industry || null,
          status: status.status,
          statusLabel: status.label,
          submittedAt: inquiry.createdAt,
          updatedAt: inquiry.updatedAt,
          closedAt: inquiry.closedAt || null,
        }
      }),
      pagination: {
        page: result.page,
        pageSize: result.limit,
        total: result.totalDocs,
        totalPages: result.totalPages,
      },
    })
  } catch (error) {
    console.error('Member inquiry history failed', { name: error instanceof Error ? error.name : 'UnknownError' })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to load your inquiry history.')
  }
}
