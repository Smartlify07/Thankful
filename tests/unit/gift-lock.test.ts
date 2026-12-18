import { describe, expect, it } from 'vitest'
import { renderGiftHtml } from '@/gift-runtime'
import { formatLockEta, isLockedAt } from '@/gift-runtime/lock'

const HOUR = 60 * 60 * 1000
const NOW = Date.parse('2026-12-17T10:00:00.000Z')

describe('gift runtime lock', () => {
  it('is locked only while the opening time is in the future', () => {
    expect(isLockedAt(NOW + HOUR, NOW)).toBe(true)
    expect(isLockedAt(NOW - HOUR, NOW)).toBe(false)
    // An unreadable time never locks a gift.
    expect(isLockedAt(Number.NaN, NOW)).toBe(false)
  })

  it('counts down in days, hours and seconds', () => {
    expect(formatLockEta(NOW + 2 * HOUR + 5 * 60 * 1000, NOW)).toBe('Opens in 2h 05m')
    expect(formatLockEta(NOW + 50 * HOUR, NOW)).toBe('Opens in 2 days 2h')
    expect(formatLockEta(NOW + 3 * 60 * 1000 + 2 * 1000, NOW)).toBe('Opens in 03m 02s')
    expect(formatLockEta(NOW + 24 * HOUR, NOW)).toBe('Opens in 1 day')
    expect(formatLockEta(NOW - 1000, NOW)).toBe('Open now')
  })

  it('carries the opening time in the payload and leaves classic notes untouched', () => {
    const locked = renderGiftHtml({
      recipientName: 'Ada',
      senderName: '',
      body: 'Hi',
      opensAt: '2026-12-25T07:00:00.000Z',
    })
    expect(locked).toContain('"opensAt":"2026-12-25T07:00:00.000Z"')
    const free = renderGiftHtml({ recipientName: 'Ada', senderName: '', body: 'Hi' })
    expect(free).not.toContain('"opensAt"')
    expect(free).toContain('id="gift-lock"')
  })
})
