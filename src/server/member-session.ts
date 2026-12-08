import type { NextRequest } from 'next/server'
import { getPayloadClient } from './get-payload'

export async function getActiveMember(request: NextRequest) {
  const payload = await getPayloadClient()
  const auth = await payload.auth({ headers: request.headers, canSetHeaders: false })
  if (!auth.user || auth.user.collection !== 'members' || auth.user.status !== 'active') return null
  return { payload, user: auth.user }
}
