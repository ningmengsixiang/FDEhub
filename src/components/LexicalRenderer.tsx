import type { ReactNode } from 'react'

type Node = {
  type?: string
  text?: string
  format?: number | string
  tag?: string
  listType?: string
  url?: string
  children?: Node[]
}

function safeHref(href: string): string | undefined {
  try {
    const parsed = new URL(href, process.env.NEXT_PUBLIC_SITE_URL || 'https://fdehub.invalid')
    if (['https:', 'http:', 'mailto:'].includes(parsed.protocol)) return href
  } catch {
    return undefined
  }
  return undefined
}

function renderText(node: Node, key: string): ReactNode {
  let output: ReactNode = node.text || ''
  const format = typeof node.format === 'number'
    ? node.format
    : typeof node.format === 'string'
      ? Number(node.format)
      : 0

  if ((format & 1) !== 0) output = <strong>{output}</strong>
  if ((format & 2) !== 0) output = <em>{output}</em>
  if ((format & 4) !== 0) output = <s>{output}</s>
  if ((format & 8) !== 0) output = <u>{output}</u>
  if ((format & 16) !== 0) output = <code>{output}</code>
  return <span key={key}>{output}</span>
}

function renderNode(node: Node, key: string): ReactNode {
  const children = (node.children || []).map((child, index) => renderNode(child, `${key}-${index}`))
  switch (node.type) {
    case 'text':
      return renderText(node, key)
    case 'linebreak':
      return <br key={key} />
    case 'paragraph':
      return <p key={key}>{children}</p>
    case 'heading': {
      const tag = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(node.tag || '')
        ? node.tag as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
        : 'h2'
      if (tag === 'h1') return <h2 key={key}>{children}</h2>
      if (tag === 'h2') return <h2 key={key}>{children}</h2>
      if (tag === 'h3') return <h3 key={key}>{children}</h3>
      if (tag === 'h4') return <h4 key={key}>{children}</h4>
      if (tag === 'h5') return <h5 key={key}>{children}</h5>
      return <h6 key={key}>{children}</h6>
    }
    case 'quote':
      return <blockquote key={key}>{children}</blockquote>
    case 'list':
      return node.listType === 'number'
        ? <ol key={key}>{children}</ol>
        : <ul key={key}>{children}</ul>
    case 'listitem':
      return <li key={key}>{children}</li>
    case 'link':
    case 'autolink': {
      const href = typeof node.url === 'string' ? safeHref(node.url) : undefined
      return href ? <a key={key} href={href} rel="nofollow noopener noreferrer">{children}</a> : <span key={key}>{children}</span>
    }
    case 'code':
      return <pre key={key}><code>{children}</code></pre>
    default:
      return <span key={key}>{children}</span>
  }
}

export function LexicalRenderer({ data }: { data: unknown }) {
  if (!data || typeof data !== 'object') return null
  const root = (data as { root?: Node }).root
  if (!root || !Array.isArray(root.children)) return null
  return <div className="lexical-content">{root.children.map((node, index) => renderNode(node, String(index)))}</div>
}
