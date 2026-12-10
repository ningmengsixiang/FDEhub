export const MEMBER_CONTENT_TYPES = [
  'content',
  'playbooks',
  'cases',
  'resources',
  'community-posts',
  'courses',
] as const

export type MemberContentType = (typeof MEMBER_CONTENT_TYPES)[number]

export function isMemberContentType(value: unknown): value is MemberContentType {
  return typeof value === 'string' && (MEMBER_CONTENT_TYPES as readonly string[]).includes(value)
}

export function getMemberContentHref(type: MemberContentType, id: string, slug?: string | null): string {
  if (type === 'courses') return `/academy/courses/${encodeURIComponent(id)}`
  const key = encodeURIComponent(slug || id)
  switch (type) {
    case 'content': return `/academy/${key}`
    case 'playbooks': return `/engineering/${key}`
    case 'cases': return `/delivery/${key}`
    case 'resources': return `/resources/${key}`
    case 'community-posts': return `/community/${key}`
  }
}
