import { describe, expect, it } from 'vitest'
import { formatLockTime, isLockedUntil, lockTimeProblem } from '@/lib/lock-time'

const NOW = Date.parse('2026-12-17T10:00:00.000Z')

describe('lockTimeProblem', () => {
  it('accepts times between 5 minutes and a year ahead', () => {
    expect(lockTimeProblem(undefined, NOW)).toBeNull()
    expect(lockTimeProblem('2026-12-17T10:06:00.000Z', NOW)).toBeNull()
    expect(lockTimeProblem('2027-12-10T10:00:00.000Z', NOW)).toBeNull()
  })

  it('rejects past, too-soon, too-far and unreadable times', () => {
    expect(lockTimeProblem('2026-12-17T10:03:00.000Z', NOW)).toMatch(/5 minutes/)
    expect(lockTimeProblem('2026-12-01T10:00:00.000Z', NOW)).toMatch(/5 minutes/)
    expect(lockTimeProblem('2028-01-01T10:00:00.000Z', NOW)).toMatch(/year/)
    expect(lockTimeProblem('soon', NOW)).toMatch(/could not be read/)
  })
})

describe('isLockedUntil and formatLockTime', () => {
  it('knows whether a lock is still shut', () => {
    expect(isLockedUntil('2026-12-18T10:00:00.000Z', NOW)).toBe(true)
    expect(isLockedUntil('2026-12-17T09:00:00.000Z', NOW)).toBe(false)
    expect(isLockedUntil(null, NOW)).toBe(false)
  })

  it('formats a lock as weekday, day, month and time', () => {
    expect(formatLockTime('2026-12-18T07:00:00.000Z')).toMatch(/Dec/)
    expect(formatLockTime('2026-12-18T07:00:00.000Z')).toMatch(/\d\d?:\d\d/)
  })
})
