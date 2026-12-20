import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { generateSecret, hashSecret, SECRET_BYTES } from '@/server/auth/secrets'

describe('sign-in secrets', () => {
  it('generates 32-byte secrets as 43-char base64url strings', () => {
    const secret = generateSecret()
    expect(SECRET_BYTES).toBe(32)
    expect(secret).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(Buffer.from(secret, 'base64url')).toHaveLength(32)
  })

  it('is random across many calls', () => {
    const secrets = new Set(Array.from({ length: 200 }, () => generateSecret()))
    expect(secrets.size).toBe(200)
  })

  it('hashes to lowercase sha256 hex matching node crypto', () => {
    const secret = generateSecret()
    const hash = hashSecret(secret)
    expect(hash).toBe(createHash('sha256').update(secret).digest('hex'))
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hashSecret(secret)).toBe(hash)
    expect(hashSecret(generateSecret())).not.toBe(hash)
  })
})
