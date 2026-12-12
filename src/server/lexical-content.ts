export type LexicalNode = Record<string, unknown>

const allowedTypes = new Set([
  'root', 'paragraph', 'heading', 'text', 'linebreak',
  'list', 'listitem', 'quote', 'link', 'code', 'code-highlight',
])
const allowedKeys = new Set([
  'type', 'version', 'children', 'direction', 'format', 'indent',
  'text', 'detail', 'mode', 'style', 'tag', 'listType', 'start',
  'value', 'url', 'rel', 'target', 'title', 'language',
])

export type LexicalValidation = {
  valid: boolean
  plainText: string
  reason?: string
}

export function validateLexicalDocument(value: unknown): LexicalValidation {
  let nodeCount = 0
  const textParts: string[] = []

  const visit = (input: unknown, depth: number, quoteDepth = 0): string | null => {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return 'Every Lexical node must be an object.'
    if (depth > 12) return 'Lexical document nesting is too deep.'
    nodeCount += 1
    if (nodeCount > 2000) return 'Lexical document contains too many nodes.'

    const node = input as LexicalNode
    if (Object.keys(node).some((key) => !allowedKeys.has(key))) return 'Lexical node contains unsupported properties.'
    if (typeof node.type !== 'string' || !allowedTypes.has(node.type)) return 'Lexical document contains an unsupported node type.'
    if (node.version !== undefined && node.version !== 1) return 'Unsupported Lexical node version.'
    const nextQuoteDepth = quoteDepth + (node.type === 'quote' ? 1 : 0)
    if (nextQuoteDepth > 2) return 'Quote nesting cannot exceed two levels.'

    if (node.type === 'root' || node.type === 'paragraph' || node.type === 'heading' ||
        node.type === 'list' || node.type === 'listitem' || node.type === 'quote' ||
        node.type === 'link' || node.type === 'code') {
      if (!Array.isArray(node.children)) return 'Container nodes must include children.'
      for (const child of node.children) {
        const error = visit(child, depth + 1, nextQuoteDepth)
        if (error) return error
      }
    } else if (node.children !== undefined) {
      return 'Inline nodes cannot contain child nodes.'
    }

    if (node.type === 'text' || node.type === 'code-highlight') {
      if (typeof node.text !== 'string' || node.text.length > 12000) return 'Text nodes must contain bounded text.'
      if (node.text.includes('\u0000')) return 'Text nodes cannot contain null characters.'
      textParts.push(node.text)
    }
    if (node.type === 'link') {
      if (typeof node.url !== 'string' || node.url.length > 2048) return 'Links must contain a valid URL.'
      try {
        const parsed = new URL(node.url)
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return 'Only HTTP and HTTPS links are allowed.'
      } catch {
        return 'Links must contain a valid URL.'
      }
    }
    if (node.type === 'heading' && !['h2', 'h3'].includes(String(node.tag))) return 'Only H2 and H3 headings are supported.'
    if (node.type === 'list' && !['bullet', 'number'].includes(String(node.listType))) return 'Only ordered and unordered lists are supported.'
    if (node.type === 'linebreak') textParts.push('\n')
    return null
  }

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { valid: false, plainText: '', reason: 'Lexical document must be an object.' }
  }
  if (Object.keys(value).some((key) => key !== 'root')) return { valid: false, plainText: '', reason: 'Lexical document contains unsupported top-level properties.' }
  const root = (value as LexicalNode).root
  if (!root || typeof root !== 'object' || Array.isArray(root) || (root as LexicalNode).type !== 'root') {
    return { valid: false, plainText: '', reason: 'Lexical document must include a root node.' }
  }
  const reason = visit(root, 0)
  const plainText = textParts.join('').replace(/[ \t]+\n/g, '\n').trim()
  if (reason) return { valid: false, plainText, reason }
  if (plainText.length > 12000) return { valid: false, plainText, reason: 'Plain text content exceeds 12,000 characters.' }
  return { valid: true, plainText }
}
