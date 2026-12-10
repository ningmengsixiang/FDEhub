import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { getPayloadClient } = vi.hoisted(() => ({ getPayloadClient: vi.fn() }))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))

import { getActiveMember } from '../src/server/member-session'

describe('cookie-aware member session resolution', () => {
  beforeEach(() => getPayloadClient.mockReset())

  it('converts the HttpOnly cookie into a Payload JWT auth header', async () => {
    const auth = vi.fn().mockResolvedValue({
      user: { id: 7, collection: 'members', status: 'active' },
    })
    const payload = { auth }
    getPayloadClient.mockResolvedValue(payload)
    const request = new NextRequest('http://localhost/api/v1/courses/12/enroll', {
      headers: { cookie: 'fdehub-member-token=browser.jwt.value' },
    })

    const session = await getActiveMember(request)

    expect(session?.user.id).toBe(7)
    const authOptions = auth.mock.calls[0][0]
    expect(authOptions.headers.get('authorization')).toBe('JWT browser.jwt.value')
    expect(authOptions.canSetHeaders).toBe(false)
  })

  it('keeps an explicit native-client authorization header over the cookie', async () => {
    const auth = vi.fn().mockResolvedValue({
      user: { id: 7, collection: 'members', status: 'active' },
    })
    getPayloadClient.mockResolvedValue({ auth })
    const request = new NextRequest('http://localhost/api/v1/courses/12/enroll', {
      headers: {
        authorization: 'JWT native.jwt.value',
        cookie: 'fdehub-member-token=browser.jwt.value',
      },
    })

    await getActiveMember(request)

    expect(auth.mock.calls[0][0].headers.get('authorization')).toBe('JWT native.jwt.value')
  })

  it('rejects suspended and non-member identities', async () => {
    const auth = vi.fn().mockResolvedValue({
      user: { id: 7, collection: 'members', status: 'suspended' },
    })
    getPayloadClient.mockResolvedValue({ auth })
    const request = new NextRequest('http://localhost/api/v1/courses/12/enroll', {
      headers: { cookie: 'fdehub-member-token=browser.jwt.value' },
    })

    expect(await getActiveMember(request)).toBeNull()
  })
})
