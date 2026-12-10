import type { NextRequest } from 'next/server'
import { getPayloadClient } from './get-payload'
import { getMemberAuthorization } from './member-auth-cookie'

export async function getActiveMember(request: NextRequest) {
  const payload = await getPayloadClient()
  const headers = new Headers(request.headers)
  const authorization = getMemberAuthorization(request)
  if (authorization) headers.set('authorization', authorization)
  const auth = await payload.auth({ headers, canSetHeaders: false })
  if (!auth.user || auth.user.collection !== 'members' || auth.user.status !== 'active') return null
  return { payload, user: auth.user }
}
