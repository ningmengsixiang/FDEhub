import { describe, expect, it } from 'vitest'
import {
  canAuthorContent,
  canReviewContent,
  hasStaffRole,
  isAdmin,
  isMember,
  isOwner,
} from '../src/access/rbac'

describe('FDEhub role access helpers', () => {
  const author = { id: 'u-1', collection: 'users', role: 'author' as const }
  const reviewer = { id: 'u-2', collection: 'users', role: 'reviewer' as const }
  const admin = { id: 'u-3', collection: 'users', role: 'admin' as const }
  const member = { id: 'm-1', collection: 'members' }

  it('allows authors to create content but not review it', () => {
    expect(canAuthorContent(author)).toBe(true)
    expect(canReviewContent(author)).toBe(false)
  })

  it('allows reviewers to review content but does not treat them as admin', () => {
    expect(canReviewContent(reviewer)).toBe(true)
    expect(isAdmin(reviewer)).toBe(false)
  })

  it('limits admin role to the staff users collection', () => {
    expect(isAdmin(admin)).toBe(true)
    expect(hasStaffRole({ ...admin, collection: 'members' }, ['admin'])).toBe(false)
  })

  it('keeps members separate from staff', () => {
    expect(isMember(member)).toBe(true)
    expect(canAuthorContent(member)).toBe(false)
  })

  it('blocks suspended members from member-only actions', () => {
    expect(isMember({ id: 'm-2', collection: 'members', status: 'suspended' } as never)).toBe(false)
    expect(isMember({ id: 'm-3', collection: 'members', status: 'active' } as never)).toBe(true)
  })

  it('checks record ownership without coercing absent IDs', () => {
    expect(isOwner(member, 'm-1')).toBe(true)
    expect(isOwner(member, 'm-2')).toBe(false)
    expect(isOwner(member, undefined)).toBe(false)
  })
})
