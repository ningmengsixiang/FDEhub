import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getPayloadClient } = vi.hoisted(() => ({
  getPayloadClient: vi.fn(),
}))
vi.mock('@/server/get-payload', () => ({ getPayloadClient }))

import { GET } from '../src/app/api/v1/ready/route'

describe('GET /api/v1/ready', () => {
  beforeEach(() => {
    getPayloadClient.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('reports ready only after a database-backed collection query succeeds', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [] })
    getPayloadClient.mockResolvedValue({ find })

    const response = await GET()
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.status).toBe('ready')
    expect(body.checks).toEqual({ database: 'ok' })
    expect(body).not.toHaveProperty('databaseUrl')
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(find).toHaveBeenCalledWith({
      collection: 'users',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  })

  it('returns a generic 503 response when PostgreSQL is unavailable', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const find = vi.fn().mockRejectedValue(new Error('database password must not leak'))
    getPayloadClient.mockResolvedValue({ find })

    const response = await GET()
    const body = await response.json()
    const serialized = JSON.stringify(body)

    expect(response.status).toBe(503)
    expect(body.status).toBe('not_ready')
    expect(body.checks).toEqual({ database: 'unavailable' })
    expect(serialized).not.toContain('database password')
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(errorSpy).toHaveBeenCalledOnce()
  })
})
