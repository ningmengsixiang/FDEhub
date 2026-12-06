import { NextRequest, NextResponse } from 'next/server'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

type RouteArgs = { params: Promise<{ slug: string }> }

export async function GET(request: NextRequest, { params }: RouteArgs) {
  const { slug } = await params
  if (!slug || slug.length > 180) {
    return NextResponse.json(
      { error: { code: 'INVALID_SLUG', message: 'Resource slug is invalid.' } },
      { status: 400 },
    )
  }

  try {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: 'resources',
      where: {
        and: [
          { slug: { equals: slug } },
          { _status: { equals: 'published' } },
          { editorialStatus: { equals: 'published' } },
          { publishedAt: { less_than_equal: new Date().toISOString() } },
          { downloadable: { equals: true } },
          { licenseStatus: { equals: 'approved' } },
          { securityReviewedAt: { exists: true } },
        ],
      },
      limit: 1,
      depth: 2,
      // All publication, license and security states are explicitly constrained above.
      // Override only to obtain the private S3 object metadata for a signed redirect.
      overrideAccess: true,
    })

    const resource = result.docs[0]
    if (!resource || !resource.file || typeof resource.file === 'string') {
      return NextResponse.json(
        { error: { code: 'RESOURCE_NOT_AVAILABLE', message: 'This resource is not currently downloadable.' } },
        { status: 404 },
      )
    }

    const media = resource.file as unknown as Record<string, unknown>
    if (media.scanStatus !== 'clean' || !media.securityReviewedAt) {
      return NextResponse.json(
        { error: { code: 'FILE_REVIEW_PENDING', message: 'This file is not available until its security scan is approved.' } },
        { status: 404 },
      )
    }

    const url = typeof media.url === 'string' ? media.url : undefined
    if (!url) {
      return NextResponse.json(
        { error: { code: 'FILE_NOT_AVAILABLE', message: 'The file is not currently available.' } },
        { status: 404 },
      )
    }

    const destination = new URL(url, request.nextUrl.origin)
    const siteOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).origin
    const allowedOrigins = new Set([request.nextUrl.origin, siteOrigin])
    for (const candidate of [process.env.S3_PUBLIC_URL, process.env.S3_ENDPOINT]) {
      if (candidate) {
        try {
          allowedOrigins.add(new URL(candidate).origin)
        } catch {
          // Invalid storage URLs are never trusted.
        }
      }
    }
    if (!['https:', 'http:'].includes(destination.protocol) || !allowedOrigins.has(destination.origin)) {
      return NextResponse.json(
        { error: { code: 'INVALID_FILE_URL', message: 'The file location is invalid.' } },
        { status: 502 },
      )
    }

    return NextResponse.redirect(destination, {
      status: 302,
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch {
    return NextResponse.json(
      { error: { code: 'DOWNLOAD_UNAVAILABLE', message: 'Download is temporarily unavailable.' } },
      { status: 503 },
    )
  }
}
