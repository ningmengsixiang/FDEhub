import { describe, expect, it } from 'vitest'
import { validateLexicalDocument } from '@/server/lexical-content'

const paragraph = (text: string) => ({
  type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0,
  children: [{ type: 'text', version: 1, text, detail: 0, format: 0, mode: 'normal', style: '' }],
})

describe('validateLexicalDocument', () => {
  it('accepts supported paragraph and extracts plain text', () => {
    const result = validateLexicalDocument({ root: {
      type: 'root', version: 1, direction: 'ltr', format: '', indent: 0,
      children: [paragraph('Hello FDEhub')],
    } })
    expect(result.valid).toBe(true)
    expect(result.plainText).toBe('Hello FDEhub')
  })

  it('rejects unknown node types and arbitrary properties', () => {
    const root = { type: 'root', children: [{ type: 'html', html: '<script />' }] }
    expect(validateLexicalDocument({ root }).valid).toBe(false)
    expect(validateLexicalDocument({ root: { type: 'root', children: [{ ...paragraph('x'), onClick: 'alert(1)' }] } }).valid).toBe(false)
  })

  it('rejects unsafe link protocols', () => {
    const link = { type: 'link', url: 'javascript:alert(1)', children: [paragraph('click')] }
    expect(validateLexicalDocument({ root: { type: 'root', children: [link] } }).valid).toBe(false)
  })

  it('extracts code-highlight text and rejects excessive quote nesting', () => {
    const code = { type: 'code-highlight', version: 1, text: 'const x = 1' }
    const result = validateLexicalDocument({ root: { type: 'root', children: [{ type: 'code', children: [code] }] } })
    expect(result.valid).toBe(true)
    expect(result.plainText).toBe('const x = 1')
    const nestedQuote = { type: 'quote', children: [{ type: 'quote', children: [{ type: 'quote', children: [paragraph('deep')] }] }] }
    expect(validateLexicalDocument({ root: { type: 'root', children: [nestedQuote] } }).valid).toBe(false)
  })

  it('rejects unsupported heading levels and excessive nesting', () => {
    expect(validateLexicalDocument({ root: { type: 'root', children: [{ type: 'heading', tag: 'h1', children: [] }] } }).valid).toBe(false)
    let nested: Record<string, unknown> = paragraph('deep')
    for (let i = 0; i < 14; i++) nested = { type: 'quote', children: [nested] }
    expect(validateLexicalDocument({ root: { type: 'root', children: [nested] } }).valid).toBe(false)
  })
})
