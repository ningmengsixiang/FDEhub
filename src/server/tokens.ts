import { createHash, randomBytes } from 'node:crypto'

export function createOneTimeToken(): string {
  return randomBytes(32).toString('hex')
}

export function hashOneTimeToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

export function isValidOneTimeToken(token: string): boolean {
  return /^[a-f0-9]{64}$/i.test(token)
}
