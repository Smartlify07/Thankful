import { describe, expect, it } from 'vitest'
import { GIFT_OCCASION_IDS, giftOccasionKit } from '@/gift-runtime/occasions'
import {
  formatNaira,
  isPremiumNote,
  OCCASIONS,
  ORDER_REFERENCE_PATTERN,
} from '@/lib/occasions'
import { STICKER_IDS } from '@/lib/contracts'

describe('occasion kits', () => {
  it('declares four distinct kits whose stickers are all known ids', () => {
    expect(OCCASIONS.map((kit) => kit.id)).toEqual([
      'birthday',
      'wedding',
      'graduation',
      'newbaby',
    ])
    for (const kit of OCCASIONS) {
      expect(kit.stickers.length).toBeGreaterThanOrEqual(5)
      expect(kit.stickers.length).toBeLessThanOrEqual(8)
      for (const id of [...kit.stickers, ...kit.dressing, kit.icon]) {
        expect(STICKER_IDS).toContain(id)
      }
      for (const id of kit.dressing) expect(kit.stickers).toContain(id)
      expect(kit.tapeClass).toMatch(/^bg-(coral|cobalt|mint|sky)$/)
    }
  })

  it('keeps the app and runtime kit tables in sync', () => {
    expect([...GIFT_OCCASION_IDS]).toEqual(OCCASIONS.map((kit) => kit.id))
    for (const kit of OCCASIONS) {
      expect([...giftOccasionKit(kit.id).stickers]).toEqual([...kit.stickers])
    }
  })

  it('treats an occasion box or a time lock as premium', () => {
    expect(isPremiumNote({ design: { sheet: 'classic', stickers: [] } })).toBe(false)
    expect(isPremiumNote({ design: { occasion: 'birthday' } })).toBe(true)
    expect(isPremiumNote({ design: {}, opensAt: '2026-12-25T07:00:00.000Z' })).toBe(true)
    expect(isPremiumNote({ design: { occasion: null }, opensAt: null })).toBe(false)
  })

  it('formats the price and validates order references', () => {
    expect(formatNaira(500)).toBe('₦500')
    expect(ORDER_REFERENCE_PATTERN.test(`tk-${'a'.repeat(32)}`)).toBe(true)
    expect(ORDER_REFERENCE_PATTERN.test('tk_short')).toBe(false)
  })
})
