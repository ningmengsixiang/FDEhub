import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const pages = [
  'index.html',
  'knowledge.html',
  'playbooks.html',
  'cases.html',
  'resources.html',
  'community.html',
  'community-submit.html',
  'consulting.html',
  'consulting-request.html',
  'dashboard.html',
  'about.html',
  'case-detail.html',
  'playbook-detail.html',
  'resource-detail.html',
  'playbook-agent-production.html',
]

const readPrototype = (path: string) =>
  readFileSync(resolve(process.cwd(), 'prototype', path), 'utf8')

describe('FDEhub prototype visual consistency', () => {
  it.each(pages)('%s uses the canonical theme assets and shared shell', (page) => {
    const html = readPrototype(page)
    const header = html.match(/<header[\\s\\S]*?<\\/header>/)?.[0] ?? ''
    const footer = html.match(/<footer[\\s\\S]*?<\\/footer>/)?.[0] ?? ''

    expect(html).toContain('assets/site.css')
    expect(html).toContain('assets/site.js')
    expect(html).toMatch(/<html[^>]+data-theme="(?:dark|light)"/)
    expect(header).toContain('cyber-header')
    expect(header).toContain('data-theme-toggle')
    expect(header).toContain('data-mobile-toggle')
    expect(header).toContain('logo-day')
    expect(header).toContain('logo-night')
    expect(footer).toContain('cyber-footer')
    expect(footer).toContain('logo-day')
    expect(footer).toContain('logo-night')
  })

  it('keeps responsive and theme rules in the single canonical stylesheet', () => {
    const css = readFileSync(resolve(process.cwd(), 'prototype/assets/site.css'), 'utf8')
    expect(css).toContain(':root[data-theme="light"]')
    expect(css).toContain(':root[data-theme="dark"]')
    expect(css).toMatch(/@media\\s*\\(max-width:/)
    expect(css).toContain('.cyber-header')
    expect(css).toContain('.cyber-footer')
  })
})
