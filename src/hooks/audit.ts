import type { CollectionAfterChangeHook } from 'payload'

/**
 * Lightweight audit trail: captures entity identity and editorial state only.
 * Never persist full form bodies, passwords, tokens, file metadata or PII here.
 */
export const auditAfterChange: CollectionAfterChangeHook = async ({
  collection,
  doc,
  operation,
  req,
}) => {
  const snapshot = doc as Record<string, unknown>
  const metadata: Record<string, unknown> = {}

  for (const field of ['slug', 'editorialStatus', 'status', 'caseKind', 'resourceKind']) {
    const value = snapshot[field]
    if (typeof value === 'string' || typeof value === 'number') {
      metadata[field] = value
    }
  }

  try {
    await req.payload.create({
      collection: 'audit-logs',
      // 加入当前请求事务：审计行通过外键引用操作者（如后台用户）自身时，
      // 若改用独立事务会等待外层事务的行锁，导致该表被永久锁死。
      req,
      overrideAccess: true,
      data: {
        actor: req.user?.collection === 'users' ? req.user.id : undefined,
        actorCollection: req.user?.collection || 'system',
        actorID: req.user?.id !== undefined ? String(req.user.id) : undefined,
        action: `${collection.slug}.${operation}`,
        entityType: collection.slug,
        entityID: String(doc.id),
        metadataRedacted: metadata,
      },
    })
  } catch (error) {
    // Business writes should not fail solely because audit persistence is unavailable.
    console.error('Audit event write failed', {
      collection: collection.slug,
      operation,
      errorName: error instanceof Error ? error.name : 'UnknownError',
    })
  }

  return doc
}
