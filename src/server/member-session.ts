import { getPayloadClient } from '@/server/get-payload'

export async function getActiveMember(headers: Headers) {
  const payload = await getPayloadClient()
  const auth = await payload.auth({ headers, canSetHeaders: false })
  const user = auth.user
  if (!user || user.collection !== 'members' || user.status !== 'active') return null
  return { payload, user }
}
