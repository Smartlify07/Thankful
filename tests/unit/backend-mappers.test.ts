import { describe, expect, it } from 'vitest'
import type { Message } from '@/db/schema'
import {
  isRateLimited,
  RATE_LIMIT_CODE,
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
  RateLimitError,
  rateLimitWindowStart,
} from '@/server/rate-limit'
import {
  parseGiftDesign,
  toGiftView,
  toShelfMessage,
} from '@/server/mappers/messages'

const ownerKeyHash = 'a'.repeat(64)
const now = new Date('2026-12-16T10:00:00.000Z')

const row: Message = {
  id: '8f14e45f-ceea-467f-a1d0-1a2b3c4d5e6f',
  token: 'A'.repeat(22),
  recipientName: 'Mira',
  senderName: '',
  body: 'Thank you!',
  design: { sheet: 'classic', stickers: [] },
  photos: [],
  ownerKeyHash,
  createdAt: now,
  expiresAt: null,
  firstOpenedAt: null,
  openCount: 0,
  opensAt: null,
  deletedAt: null,
}

describe('toGiftView', () => {
  it('projects only public fields and never exposes ownerKeyHash or id', () => {
    const view = toGiftView(row)
    expect(view).toEqual({
      token: row.token,
      recipientName: 'Mira',
      senderName: '',
      body: 'Thank you!',
      design: { sheet: 'classic', stickers: [] },
      photoData: [],
      createdAt: now.toISOString(),
      opensAt: null,
      firstOpenedAt: null,
    })
    expect('ownerKeyHash' in view).toBe(false)
    expect('id' in view).toBe(false)
    expect('deletedAt' in view).toBe(false)
    expect('openCount' in view).toBe(false)
    expect(JSON.stringify(view)).not.toContain(ownerKeyHash)
  })

  it('serializes timestamps as ISO strings', () => {
    const view = toGiftView({ ...row, firstOpenedAt: now, opensAt: now })
    expect(view.firstOpenedAt).toBe(now.toISOString())
    expect(view.opensAt).toBe(now.toISOString())
  })

  it('only projects valid processed photo data', () => {
    const good = {
      id: '11111111-1111-4111-8111-111111111111',
      dataUrl: 'data:image/jpeg;base64,AAAA',
    }
    const bad = {
      id: '22222222-2222-4222-8222-222222222222',
      dataUrl: 'https://evil.test/p.png',
    }
    const view = toGiftView({ ...row, photos: [good, bad] })
    expect(view.photoData).toEqual([good])
  })
})

describe('toShelfMessage', () => {
  it('maps owner shelf fields with ISO dates and openCount', () => {
    const shelf = toShelfMessage({
      ...row,
      firstOpenedAt: now,
      openCount: 2,
      expiresAt: now,
    })
    expect(shelf).toEqual({
      id: row.id,
      token: row.token,
      recipientName: 'Mira',
      senderName: '',
      body: 'Thank you!',
      design: { sheet: 'classic', stickers: [] },
      createdAt: now.toISOString(),
      expiresAt: now.toISOString(),
      opensAt: null,
      firstOpenedAt: now.toISOString(),
      openCount: 2,
    })
    expect('ownerKeyHash' in shelf).toBe(false)
  })
})

describe('parseGiftDesign', () => {
  it('normalizes legacy or malformed stored designs to defaults', () => {
    expect(parseGiftDesign({})).toEqual({ sheet: 'classic', stickers: [] })
    expect(parseGiftDesign({ sheet: 'wood' })).toEqual({
      sheet: 'classic',
      stickers: [],
    })
    expect(parseGiftDesign(null)).toEqual({ sheet: 'classic', stickers: [] })
    expect(parseGiftDesign({ sheet: 'ruled', stickers: ['heart'] })).toEqual({
      sheet: 'ruled',
      stickers: ['heart'],
    })
  })
})

describe('rate limit helpers', () => {
  it('allows 29 recent notes and blocks at 30', () => {
    expect(RATE_LIMIT_MAX).toBe(30)
    expect(RATE_LIMIT_WINDOW_MS).toBe(60 * 60 * 1000)
    expect(isRateLimited(0)).toBe(false)
    expect(isRateLimited(29)).toBe(false)
    expect(isRateLimited(30)).toBe(true)
    expect(isRateLimited(31)).toBe(true)
  })

  it('computes the rolling window start an hour back', () => {
    const at = Date.parse('2026-12-16T10:00:00.000Z')
    expect(rateLimitWindowStart(at).toISOString()).toBe(
      '2026-12-16T09:00:00.000Z',
    )
  })

  it('throws a coded rate limit error', () => {
    const error = new RateLimitError()
    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('RateLimitError')
    expect(error.code).toBe(RATE_LIMIT_CODE)
    expect(error.message).toContain('Try again soon')
  })
})
