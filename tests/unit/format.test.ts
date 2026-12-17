import { describe, expect, it } from 'vitest'
import {
  excerpt,
  formatShortDate,
  giftFileName,
  giftUrl,
  whatsappShareUrl,
} from '@/lib/format'

describe('format helpers', () => {
  it('excerpt collapses whitespace and trims with an ellipsis', () => {
    expect(excerpt('  Thank   you\nfor the soup  ')).toBe('Thank you for the soup')
    expect(excerpt('a'.repeat(140), 20)).toBe(`${'a'.repeat(19)}…`)
  })

  it('giftFileName slugifies names and falls back to someone', () => {
    expect(giftFileName('Ada Lovelace')).toBe('thankful-for-ada-lovelace.html')
    expect(giftFileName('  Chloé!!  ')).toBe('thankful-for-chloe.html')
    expect(giftFileName('')).toBe('thankful-for-someone.html')
  })

  it('builds a WhatsApp share link with an encoded message', () => {
    const link = whatsappShareUrl('https://thankful.app/g/abc', 'Ada')
    expect(link.startsWith('https://wa.me/?text=')).toBe(true)
    const text = decodeURIComponent(link.split('text=')[1] ?? '')
    expect(text).toContain('Ada')
    expect(text).toContain('https://thankful.app/g/abc')
  })

  it('giftUrl returns the path during SSR and formats dates safely', () => {
    expect(giftUrl('/g/abc')).toBe('/g/abc')
    expect(formatShortDate('not-a-date')).toBe('')
    expect(formatShortDate('2026-12-16T10:00:00.000Z')).toMatch(/Dec/)
  })
})
