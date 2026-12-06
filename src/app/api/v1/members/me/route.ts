import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  jobTitle: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(600).optional(),
  focusAreas: z.array(z.enum(['agent', 'integration', 'rag', 'production', 'career'])).max(5).optional(),
})

async function getMember(request: NextRequest) {
  const payload = await getPayloadClient()
  const auth = await payload.auth({ headers: request.headers, canSetHeaders: false })
  if (!auth.user || auth.user.collection !== 'members' || auth.user.status !== 'active') return null
  return { payload, user: auth.user }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getMember(request)
    if (!session) {
      return NextResponse.json(
        { error: { code: 'AUTH_REQUIRED', message: 'Sign in with a member account.' } },
        { status: 401 },
      )
    }
    const { user } = session
    return NextResponse.json({
      data: {
        id: user.id,
        email: user.email,
        displayName: 'displayName' in user ? user.displayName : undefined,
        jobTitle: 'jobTitle' in user ? user.jobTitle : undefined,
        bio: 'bio' in user ? user.bio : undefined,
        focusAreas: 'focusAreas' in user ? user.focusAreas : undefined,
        createdAt: user.createdAt,
      },
    })
  } catch {
    return NextResponse.json(
      { error: { code: 'PROFILE_UNAVAILABLE', message: 'Unable to load profile.' } },
      { status: 503 },
    )
  }
}

export async function PATCH(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
      { status: 400 },
    )
  }

  const parsed = profileSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Profile fields are invalid.', fields: parsed.error.flatten().fieldErrors } },
      { status: 422 },
    )
  }

  try {
    const session = await getMember(request)
    if (!session) {
      return NextResponse.json(
        { error: { code: 'AUTH_REQUIRED', message: 'Sign in with a member account.' } },
        { status: 401 },
      )
    }

    const updated = await session.payload.update({
      collection: 'members',
      id: session.user.id,
      data: parsed.data,
      user: session.user,
      overrideAccess: false,
    })

    return NextResponse.json({
      data: {
        id: updated.id,
        displayName: updated.displayName,
        jobTitle: updated.jobTitle,
        bio: updated.bio,
        focusAreas: updated.focusAreas,
      },
    })
  } catch (error) {
    console.error('Member profile update failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return NextResponse.json(
      { error: { code: 'PROFILE_UPDATE_FAILED', message: 'Unable to update profile.' } },
      { status: 503 },
    )
  }
}
