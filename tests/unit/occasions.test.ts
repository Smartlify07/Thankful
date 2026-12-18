import { describe, expect, it } from 'vitest'
import { GIFT_OCCASION_IDS, giftOccasionKit } from '@/gift-runtime/occasions'
import {
  formatNaira,
  isPremiumNote,
  OCCASIONS,
  ORDER_REFERENCE_PATTERN,
  PAID_STAMP_PRICE_NAIRA,
  PHOTO_PRICE_NAIRA,
  PREMIUM_PRICE_NAIRA,
  quoteNote,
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

  it('treats an occasion box or a time lock as premium', () => {
    expect(isPremiumNote({ design: { sheet: 'classic', stickers: [] } })).toBe(
      false,
    )
    expect(isPremiumNote({ design: { occasion: 'birthday' } })).toBe(true)
    expect(
      isPremiumNote({ design: {}, opensAt: '2026-12-25T07:00:00.000Z' }),
    ).toBe(true)
    expect(isPremiumNote({ design: { occasion: null }, opensAt: null })).toBe(
      false,
    )
  })

  it('formats the price and validates order references', () => {
    expect(formatNaira(500)).toBe('₦500')
    expect(formatNaira(1200)).toBe('₦1,200')
    expect(ORDER_REFERENCE_PATTERN.test(`tk-${'a'.repeat(32)}`)).toBe(true)
    expect(ORDER_REFERENCE_PATTERN.test('tk_short')).toBe(false)
  })
})

describe('quoteNote — what a note costs', () => {
  const uuid = (n: number) =>
    `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
  const ink = { id: uuid(1), stamp: 'heart', x: 0.5, y: 0.5, r: 0 }
  const luxe = { id: uuid(2), stamp: 'wax-star', x: 0.5, y: 0.5, r: 0 }
  const photo = (n: number) => ({
    id: uuid(n),
    x: 0.5,
    y: 0.5,
    w: 0.4,
    r: 0,
    aspect: 1.5,
  })

  it('charges nothing for a classic note, even with free ink stamps and stickers', () => {
    for (const design of [
      { sheet: 'classic', stickers: ['heart'] },
      { sheet: 'ruled', stickers: [], stamps: [ink, { ...ink, id: uuid(3) }] },
      { sheet: 'taped', stickers: [], stamps: [], photos: [] },
    ]) {
      expect(quoteNote({ design })).toMatchObject({
        boxNaira: 0,
        stampsNaira: 0,
        photosNaira: 0,
        totalNaira: 0,
      })
      expect(isPremiumNote({ design })).toBe(false)
    }
  })

  it('prices each extra on its own', () => {
    expect(quoteNote({ design: { stamps: [ink, luxe] } }).totalNaira).toBe(200)
    expect(quoteNote({ design: { photos: [photo(4)] } }).totalNaira).toBe(500)
    expect(quoteNote({ design: { occasion: 'birthday' } }).totalNaira).toBe(500)
    expect(
      quoteNote({
        design: { sheet: 'classic', stickers: [] },
        opensAt: '2026-12-25T07:00:00.000Z',
      }).totalNaira,
    ).toBe(500)
    expect(PAID_STAMP_PRICE_NAIRA).toBe(200)
    expect(PHOTO_PRICE_NAIRA).toBe(500)
    expect(PREMIUM_PRICE_NAIRA).toBe(500)
  })

  it('adds everything on one note up to one total', () => {
    const quote = quoteNote({
      design: {
        sheet: 'taped',
        stickers: [],
        occasion: 'birthday',
        stamps: [ink, luxe, { ...luxe, id: uuid(5) }],
        photos: [photo(6), photo(7), photo(8)],
      },
      opensAt: '2026-12-25T07:00:00.000Z',
    })
    expect(quote).toEqual({
      boxNaira: 500,
      stampsNaira: 200,
      photosNaira: 500,
      totalNaira: 1200,
      totalKobo: 120_000,
    })
    expect(isPremiumNote({ design: { stamps: [luxe] } })).toBe(true)
  })

  it('ignores malformed stamp entries', () => {
    expect(
      quoteNote({ design: { stamps: [null, { stamp: 'nope' }, 'wax-heart'] } })
        .totalNaira,
    ).toBe(0)
  })
})
