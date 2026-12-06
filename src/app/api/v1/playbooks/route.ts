import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const page = Math.max(1, Math.min(10000, Number(request.nextUrl.searchParams.get('page') || 1)))
  const limit = Math.max(1, Math.min(50, Number(request.nextUrl.searchParams.get('pageSize') || 12)))
  const query = request.nextUrl.searchParams.get('q')?.trim().slice(0, 100)

  try {
    const payload = await getPayloadClient()
    const clauses: Where[] = [
      { _status: { equals: 'published' } },
      { editorialStatus: { equals: 'published' } },
      { publishedAt: { less_than_equal: new Date().toISOString() } },
    ]
    if (query) clauses.push({ or: [{ title: { like: query } }, { summary: { like: query } }] })
    const result = await payload.find({
      collection: 'playbooks',
      where: { and: clauses },
      page,
      limit,
      sort: '-publishedAt',
      depth: 1,
      overrideAccess: false,
    })
    return NextResponse.json({
      data: result.docs.map((item) => ({
        id: item.id, slug: item.slug, title: item.title, summary: item.summary,
        scope: item.scope, versionLabel: item.versionLabel, publishedAt: item.publishedAt,
        author: item.author,
      })),
      pagination: { page: result.page, pageSize: result.limit, total: result.totalDocs, totalPages: result.totalPages },
    })
  } catch {
    return NextResponse.json(
      { error: { code: 'PLAYBOOKS_UNAVAILABLE', message: 'Playbooks are temporarily unavailable.' } },
      { status: 503 },
    )
  }
}
