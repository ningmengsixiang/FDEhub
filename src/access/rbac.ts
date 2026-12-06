export type StaffRole =
  | 'super-admin'
  | 'admin'
  | 'editor'
  | 'reviewer'
  | 'publisher'
  | 'author'

export type AuthPrincipal = {
  id?: string | number
  collection?: string
  role?: StaffRole
  email?: string
  status?: 'active' | 'suspended' | null
} | null | undefined

const ADMIN_ROLES: StaffRole[] = ['super-admin', 'admin']
const EDITORIAL_ROLES: StaffRole[] = [
  'super-admin',
  'admin',
  'editor',
  'reviewer',
  'publisher',
]
const AUTHORING_ROLES: StaffRole[] = [...EDITORIAL_ROLES, 'author']

export function hasStaffRole(user: AuthPrincipal, roles: StaffRole[]): boolean {
  return Boolean(
    user &&
      user.collection === 'users' &&
      user.role &&
      roles.includes(user.role),
  )
}

export const isSuperAdmin = (user: AuthPrincipal) =>
  hasStaffRole(user, ['super-admin'])

export const isAdmin = (user: AuthPrincipal) =>
  hasStaffRole(user, ADMIN_ROLES)

export const canReviewContent = (user: AuthPrincipal) =>
  hasStaffRole(user, EDITORIAL_ROLES)

export const canAuthorContent = (user: AuthPrincipal) =>
  hasStaffRole(user, AUTHORING_ROLES)

export function isMember(user: AuthPrincipal): boolean {
  if (!user || user.collection !== 'members') return false
  return !('status' in user) || user.status === 'active'
}

export function isOwner(user: AuthPrincipal, ownerID: string | number | undefined): boolean {
  return Boolean(user && ownerID !== undefined && String(user.id) === String(ownerID))
}
