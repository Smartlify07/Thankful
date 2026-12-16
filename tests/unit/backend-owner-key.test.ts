import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  generateOwnerKey,
  hashOwnerKey,
  isOwnerKeyFormat,
  OWNER_KEY_BYTES,
  OWNER_KEY_LENGTH,
  OWNER_KEY_PATTERN,
} from '@/lib/owner-key'

describe('owner key format helpers', () => {
  it('generates 32-byte keys as 43-char base64url strings', () => {
    const key = generateOwnerKey()
    expect(OWNER_KEY_BYTES).toBe(32)
    expect(OWNER_KEY_LENGTH).toBe(43)
    expect(key).toHaveLength(43)
    expect(key).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(isOwnerKeyFormat(key)).toBe(true)
    expect(Buffer.from(key, 'base64url')).toHaveLength(32)
  })

  it('is random across many calls', () => {
    const keys = new Set(Array.from({ length: 200 }, () => generateOwnerKey()))
    expect(keys.size).toBe(200)
  })

  it('rejects malformed keys', () => {
    const key = generateOwnerKey()
    expect(isOwnerKeyFormat(key.slice(0, 42))).toBe(false)
    expect(isOwnerKeyFormat(`${key}a`)).toBe(false)
    expect(isOwnerKeyFormat(`${key.slice(0, 42)}+`)).toBe(false)
    expect(isOwnerKeyFormat(`${key.slice(0, 42)}=`)).toBe(false)
    expect(isOwnerKeyFormat('')).toBe(false)
    expect(isOwnerKeyFormat(null)).toBe(false)
    expect(isOwnerKeyFormat(undefined)).toBe(false)
    expect(isOwnerKeyFormat(123)).toBe(false)
    expect(isOwnerKeyFormat({})).toBe(false)
    expect(OWNER_KEY_PATTERN.test(` ${key}`)).toBe(false)
  })
})

describe('hashOwnerKey', () => {
  it('returns lowercase sha256 hex (64 chars) matching node crypto', async () => {
    const key = generateOwnerKey()
    const expected = createHash('sha256').update(key).digest('hex')
    const hash = await hashOwnerKey(key)
    expect(hash).toBe(expected)
    expect(hash).toHaveLength(64)
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('is deterministic and key-specific', async () => {
    const key = generateOwnerKey()
    expect(await hashOwnerKey(key)).toBe(await hashOwnerKey(key))
    expect(await hashOwnerKey(key)).not.toBe(
      await hashOwnerKey(generateOwnerKey()),
    )
  })
})
