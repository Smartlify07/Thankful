import { createHash, randomBytes } from 'node:crypto'

export const SECRET_BYTES = 32

/** 32 random bytes as a 43-char base64url secret (device keys share the shape). */
export function generateSecret(): string {
  return randomBytes(SECRET_BYTES).toString('base64url')
}

/** SHA-256 hex digest. Only hashes of secrets are ever stored. */
export function hashSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('hex')
}
