/**
 * Build a strict origin allowlist for Payload CORS and cookie-based CSRF.
 * Only absolute HTTP(S) origins are accepted; paths, credentials, queries,
 * and fragments are rejected rather than silently broadening the allowlist.
 */
export function getPayloadTrustedOrigins(
  siteURL: string,
  additionalOrigins = '',
): string[] {
  const normalizeOrigin = (value: string): string => {
    const url = new URL(value)
    if (
      (url.protocol !== 'https:' && url.protocol !== 'http:') ||
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    ) {
      throw new Error('Payload trusted origins must be absolute HTTP(S) origins without paths or credentials.')
    }
    return url.origin
  }

  const values = [siteURL, ...additionalOrigins.split(',')]
    .map((value) => value.trim())
    .filter(Boolean)

  return [...new Set(values.map(normalizeOrigin))]
}
