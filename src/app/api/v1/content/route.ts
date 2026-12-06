import { NextRequest, NextResponse } from 'next/server'
import type { Where } from 'payload'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

const querySchema = z.object({
  type: z.enum(['article', 'news', 'page']).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
})

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  )

  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'INVALID_QUERY', message: 'Search parameters are invalid.' } },
      { status: 400 },
    )
  }

  try {
    const payload = await getPayloadClient()
    const { type, q, page, pageSize } = parsed.data
    const clauses: Where[] = [
      { _status: { equals: 'published' } },
      { editorialStatus: { equals: 'published' } },
      { publishedAt: { less_than_equal: new Date().toISOString() } },
    ]

    if (type) clauses.push({ contentType: { equals: type } })
    if (q) {
      clauses.push({
        or: [
          { title: { like: q } },
          { excerpt: { like: q } },
          { slug: { like: q } },
        ],
      })
    }

    const result = await payload.find({
      collection: 'content',
      where: { and: clauses },
      page,
      limit: pageSize,
      sort: '-publishedAt',
      depth: 1,
      overrideAccess: false,
    })

    return NextResponse.json({
      data: result.docs.map((doc) => ({
        id: doc.id,
        type: doc.contentType,
        slug: doc.slug,
        title: doc.title,
        excerpt: doc.excerpt,
        category: doc.category,
        tags: doc.tags,
        author: doc.author,
        publishedAt: doc.publishedAt,
        updatedAt: doc.updatedAt,
        coverImage: doc.coverImage,
        seo: doc.seo,
      })),
      pagination: {
        page: result.page,
        pageSize: result.limit,
        total: result.totalDocs,
        totalPages: result.totalPages,
        hasNextPage: result.hasNextPage,
        hasPrevPage: result.hasPrevPage,
      },
    })
  } catch (error) {
    console.error('Public content query failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.json(
      { error: { code: 'CONTENT_UNAVAILABLE', message: 'Content is temporarily unavailable.' } },
      { status: 503 },
    )
  }
}
