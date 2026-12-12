import { describe, expect, it } from 'vitest'
import { getPayloadTrustedOrigins } from '../src/server/payload-origins'

describe('getPayloadTrustedOrigins', () => {
  it('includes the site origin and deduplicates explicitly trusted origins', () => {
    expect(getPayloadTrustedOrigins(
      'https://fdehub.example/',
      'https://admin.fdehub.example, https://admin.fdehub.example:443',
    )).toEqual([
      'https://fdehub.example',
      'https://admin.fdehub.example',
    ])
  })

  it('ignores blank optional origin entries', () => {
    expect(getPayloadTrustedOrigins('http://localhost:3000', ' , ')).toEqual([
      'http://localhost:3000',
    ])
  })

  it('rejects non-HTTP protocols', () => {
    expect(() => getPayloadTrustedOrigins('javascript:alert(1)')).toThrow()
  })

  it('rejects origins containing paths, query strings, or fragments', () => {
    expect(() => getPayloadTrustedOrigins('https://fdehub.example/admin')).toThrow()
    expect(() => getPayloadTrustedOrigins('https://fdehub.example?x=1')).toThrow()
    expect(() => getPayloadTrustedOrigins('https://fdehub.example#admin')).toThrow()
  })

  it('rejects credentials embedded in an origin', () => {
    expect(() => getPayloadTrustedOrigins('https://admin:secret@fdehub.example')).toThrow()
  })
})
