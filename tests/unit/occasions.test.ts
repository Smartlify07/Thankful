import { describe, expect, it } from 'vitest'
import { GIFT_OCCASION_IDS, giftOccasionKit } from '@/gift-runtime/occasions'
import { OCCASIONS } from '@/lib/occasions'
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
      expect(kit.tapeClass).toMatch(
        /^\[--paper-tape-color:var\(--(coral|cobalt|mint|sky)\)\]$/,
      )
    }
  })

  it('keeps the app and runtime kit tables in sync', () => {
    expect([...GIFT_OCCASION_IDS]).toEqual(OCCASIONS.map((kit) => kit.id))
    for (const kit of OCCASIONS) {
      expect([...giftOccasionKit(kit.id).stickers]).toEqual([...kit.stickers])
    }
  })
})
