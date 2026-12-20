import { describe, expect, it } from 'vitest'
import { formatMinorAsMoney, parseMoneyToMinor } from '@/lib/money'

describe('money at the provider boundary', () => {
  it('converts decimal strings to kobo and back', () => {
    expect(parseMoneyToMinor('500.00')).toBe(50_000)
    expect(parseMoneyToMinor('1200.00')).toBe(120_000)
    expect(parseMoneyToMinor('29.5')).toBe(2_950)
    expect(parseMoneyToMinor('0.01')).toBe(1)
    expect(formatMinorAsMoney(50_000)).toBe('500.00')
    expect(formatMinorAsMoney(2_950)).toBe('29.50')
    expect(formatMinorAsMoney(1)).toBe('0.01')
  })

  it('round-trips every price the note can quote', () => {
    for (const kobo of [20_000, 50_000, 70_000, 100_000, 120_000]) {
      expect(parseMoneyToMinor(formatMinorAsMoney(kobo))).toBe(kobo)
    }
  })

  it('refuses values it cannot represent exactly', () => {
    expect(() => parseMoneyToMinor('1,000.00')).toThrow()
    expect(() => parseMoneyToMinor('10.999')).toThrow()
    expect(() => parseMoneyToMinor('')).toThrow()
    expect(() => formatMinorAsMoney(-1)).toThrow()
    expect(() => formatMinorAsMoney(1.5)).toThrow()
  })
})
