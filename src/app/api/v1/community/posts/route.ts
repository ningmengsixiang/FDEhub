import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

const postSchema = z.object({
  postType: z.enum(['practice', 'discussion', 'case', 'resource']),
  title: z.string().trim().min(8).max(120),
  topic: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(20).max(500),
  // Payload Lexical rich-text JSON; size bound limits untrusted payloads.
  body: z.record(z.string(), z.unknown()).refine(
    (value) => JSON.stringify(value).length <= 30_000,
    'Post body is too large.',
  ),
})

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
      { status: 400 },
    )
  }

  const parsed = postSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Please review the post fields.', fields: parsed.error.flatten().fieldErrors } },
      { status: 422 },
    )
  }

  try {
    const payload = await getPayloadClient()
    const auth = await payload.auth({ headers: request.headers, canSetHeaders: false })
    if (!auth.user || auth.user.collection !== 'members') {
      return NextResponse.json(
        { error: { code: 'AUTH_REQUIRED', message: 'Please sign in with a verified member account.' } },
        { status: 401 },
      )
    }

    const post = await payload.create({
      collection: 'community-posts',
      data: parsed.data,
      user: auth.user,
      overrideAccess: false,
    })

    return NextResponse.json(
      {
        data: {
          id: post.id,
          slug: post.slug,
          status: post.status,
          message: 'Your contribution has been submitted for review.',
        },
      },
      { status: 201 },
    )
  } catch (error) {
    console.error('Community contribution failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.json(
      { error: { code: 'COMMUNITY_UNAVAILABLE', message: 'Unable to submit your contribution right now.' } },
      { status: 503 },
    )
  }
}
