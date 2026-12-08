import { NextRequest } from 'next/server'
import { z } from 'zod'
import { apiFailure, apiSuccess } from '@/server/api-response'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  jobTitle: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(600).optional(),
  focusAreas: z.array(z.enum(['agent', 'integration', 'rag', 'production', 'career'])).max(5).optional(),
}).strict()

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
      return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with a verified member account.')
    }
    const { user } = session
    return apiSuccess(request.headers, {
      id: user.id,
      email: user.email,
      displayName: 'displayName' in user ? user.displayName : undefined,
      jobTitle: 'jobTitle' in user ? user.jobTitle : undefined,
      bio: 'bio' in user ? user.bio : undefined,
      focusAreas: 'focusAreas' in user ? user.focusAreas : undefined,
      createdAt: user.createdAt,
    })
  } catch (error) {
    console.error('Member profile read failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to load profile.')
  }
}

export async function PATCH(request: NextRequest) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return apiFailure(request.headers, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.')
  }

  let body: unknown
  try {
    const raw = await request.text()
    if (raw.length > 12_000) {
      return apiFailure(request.headers, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.')
    }
    body = JSON.parse(raw)
  } catch {
    return apiFailure(request.headers, 400, 'INVALID_JSON', 'Request body must be valid JSON.')
  }

  const parsed = profileSchema.safeParse(body)
  if (!parsed.success) {
    return apiFailure(
      request.headers,
      422,
      'VALIDATION_ERROR',
      'Profile fields are invalid.',
      parsed.error.flatten().fieldErrors,
    )
  }
  if (Object.keys(parsed.data).length === 0) {
    return apiFailure(request.headers, 422, 'VALIDATION_ERROR', 'At least one profile field is required.')
  }

  try {
    const session = await getMember(request)
    if (!session) {
      return apiFailure(request.headers, 401, 'AUTH_REQUIRED', 'Sign in with a verified member account.')
    }

    const updated = await session.payload.update({
      collection: 'members',
      id: session.user.id,
      data: parsed.data,
      user: session.user,
      overrideAccess: false,
    })

    return apiSuccess(request.headers, {
      id: updated.id,
      displayName: updated.displayName,
      jobTitle: updated.jobTitle,
      bio: updated.bio,
      focusAreas: updated.focusAreas,
    })
  } catch (error) {
    console.error('Member profile update failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
    })
    return apiFailure(request.headers, 503, 'SERVICE_UNAVAILABLE', 'Unable to update profile.')
  }
}
