import { describe, expect, it, vi } from 'vitest'
import { findPublicMemberContent, resolvePublicMemberContent } from '../src/server/member-content'
import { getMemberContentHref, isMemberContentType } from '../src/server/member-content-types'

describe('member content visibility and routing', () => {
  it('accepts only the supported public content collections', () => {
    expect(isMemberContentType('content')).toBe(true)
    expect(isMemberContentType('courses')).toBe(true)
    expect(isMemberContentType('users')).toBe(false)
    expect(isMemberContentType('member-bookmarks')).toBe(false)
    expect(isMemberContentType(null)).toBe(false)
  })

  it('maps every content type to its public route', () => {
    expect(getMemberContentHref('content', '12', 'fde-basics')).toBe('/academy/fde-basics')
    expect(getMemberContentHref('playbooks', '13', 'agent-production')).toBe('/engineering/agent-production')
    expect(getMemberContentHref('cases', '14', 'case-study')).toBe('/delivery/case-study')
    expect(getMemberContentHref('resources', '15', 'agent-kit')).toBe('/resources/agent-kit')
    expect(getMemberContentHref('community-posts', '16', 'community-post')).toBe('/community/community-post')
    expect(getMemberContentHref('courses', '17', 'ignored-slug')).toBe('/academy/courses/17')
  })

  it('filters knowledge items by published editorial status and publication date', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 12, title: 'FDE Basics', slug: 'fde-basics', excerpt: 'Summary' }] })
    const payload = { find } as never
    const items = await findPublicMemberContent(payload, 'content', ['12', '12', '0', 'prototype-preview'])

    expect(items.get('12')).toMatchObject({ id: '12', title: 'FDE Basics', summary: 'Summary' })
    expect(items.size).toBe(1)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'content',
      where: { and: [
        { id: { in: [12] } },
        { _status: { equals: 'published' } },
        { editorialStatus: { equals: 'published' } },
        { publishedAt: { less_than_equal: expect.any(String) } },
      ] },
      pagination: false,
      overrideAccess: true,
    }))
  })

  it('requires authorization and redaction before retaining real-case bookmarks', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [] })
    await findPublicMemberContent({ find } as never, 'cases', ['21'])
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'cases',
      where: { and: [
        { id: { in: [21] } },
        { _status: { equals: 'published' } },
        { editorialStatus: { equals: 'published' } },
        { publishedAt: { less_than_equal: expect.any(String) } },
        { or: [
          { caseKind: { not_equals: 'real_authorized' } },
          { and: [
            { authorizationStatus: { equals: 'authorized' } },
            { redactionStatus: { equals: 'complete' } },
          ] },
        ] },
      ] },
    }))
  })

  it('only exposes free published courses and published community posts', async () => {
    const find = vi.fn()
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ docs: [] })
    const payload = { find } as never

    await findPublicMemberContent(payload, 'courses', ['12'])
    await findPublicMemberContent(payload, 'community-posts', ['13'])

    expect(find).toHaveBeenNthCalledWith(1, expect.objectContaining({
      collection: 'courses',
      where: { and: [
        { id: { in: [12] } },
        { status: { equals: 'published' } },
        { isFree: { equals: true } },
      ] },
    }))
    expect(find).toHaveBeenNthCalledWith(2, expect.objectContaining({
      collection: 'community-posts',
      where: { and: [
        { id: { in: [13] } },
        { status: { equals: 'published' } },
      ] },
    }))
  })

  it('does not resolve prototype IDs, external types, or unavailable targets', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [] })
    const payload = { find } as never
    expect(await resolvePublicMemberContent(payload, 'content', 'prototype-case')).toBeNull()
    expect(await resolvePublicMemberContent(payload, 'users', '12')).toBeNull()
    expect(await resolvePublicMemberContent(payload, 'content', '12')).toBeNull()
    expect(find).toHaveBeenCalledTimes(1)
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'content',
      where: { and: [
        { id: { in: [12] } },
        { _status: { equals: 'published' } },
        { editorialStatus: { equals: 'published' } },
        { publishedAt: { less_than_equal: expect.any(String) } },
      ] },
      overrideAccess: true,
    }))
  })
})
