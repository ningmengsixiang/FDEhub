import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { validateLexicalDocument } from '@/server/lexical-content'

type FixtureFile = {
  schemaVersion: string
  valid: Array<{ id: string; document: unknown; plainText: string }>
  invalid: Array<{ id: string; document: unknown; reason: string }>
}

const fixtures = JSON.parse(
  readFileSync(new URL('../docs/mobile/lexical/fixtures/community-lexical-v1.json', import.meta.url), 'utf8'),
) as FixtureFile

describe('shared Lexical V1 fixtures', () => {
  it('declares a versioned fixture contract', () => {
    expect(fixtures.schemaVersion).toBe('1.0.0')
    expect(fixtures.valid.length).toBeGreaterThan(0)
    expect(fixtures.invalid.length).toBeGreaterThan(0)
  })

  it.each(fixtures.valid)('accepts valid fixture: $id', ({ document, plainText }) => {
    const result = validateLexicalDocument(document)
    expect(result.valid).toBe(true)
    expect(result.plainText).toBe(plainText)
  })

  it.each(fixtures.invalid)('rejects invalid fixture: $id', ({ document }) => {
    expect(validateLexicalDocument(document).valid).toBe(false)
  })
})
