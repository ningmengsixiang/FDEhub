import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

const responseHeaders = { 'Cache-Control': 'no-store, max-age=0' }

export async function GET() {
  try {
    const payload = await getPayloadClient()

    // Query an existing collection so this verifies both PostgreSQL connectivity
    // and that the application schema has been migrated.
    await payload.find({
      collection: 'users',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    return NextResponse.json({
      status: 'ready',
      service: 'fdehub-web',
      checks: { database: 'ok' },
      timestamp: new Date().toISOString(),
    }, { headers: responseHeaders })
  } catch (error) {
    console.error('FDEhub readiness check failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })

    return NextResponse.json({
      status: 'not_ready',
      service: 'fdehub-web',
      checks: { database: 'unavailable' },
      timestamp: new Date().toISOString(),
    }, {
      status: 503,
      headers: responseHeaders,
    })
  }
}
