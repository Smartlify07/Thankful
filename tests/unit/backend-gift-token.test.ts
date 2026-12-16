import { describe, expect, it } from 'vitest'
import {
  generateGiftToken,
  GIFT_TOKEN_BYTES,
  GIFT_TOKEN_LENGTH,
  isGiftTokenFormat,
} from '@/lib/gift-token'

describe('gift token helpers', () => {
  it('generates 16-byte tokens as 22-char base64url strings', () => {
    const token = generateGiftToken()
    expect(GIFT_TOKEN_BYTES).toBe(16)
    expect(GIFT_TOKEN_LENGTH).toBe(22)
    expect(token).toHaveLength(22)
    expect(token).toMatch(/^[A-Za-z0-9_-]{22}$/)
    expect(isGiftTokenFormat(token)).toBe(true)
    expect(Buffer.from(token, 'base64url')).toHaveLength(16)
  })

  it('is random across many calls', () => {
    const tokens = new Set(
      Array.from({ length: 300 }, () => generateGiftToken()),
    )
    expect(tokens.size).toBe(300)
  })

  it('rejects malformed tokens', () => {
    const token = generateGiftToken()
    expect(isGiftTokenFormat(token.slice(0, 21))).toBe(false)
    expect(isGiftTokenFormat(`${token}a`)).toBe(false)
    expect(isGiftTokenFormat(`${token.slice(0, 21)}+`)).toBe(false)
    expect(isGiftTokenFormat(`${token.slice(0, 21)}/`)).toBe(false)
    expect(isGiftTokenFormat('')).toBe(false)
    expect(isGiftTokenFormat(null)).toBe(false)
    expect(isGiftTokenFormat(undefined)).toBe(false)
    expect(isGiftTokenFormat(42)).toBe(false)
    expect(isGiftTokenFormat({})).toBe(false)
  })
})
