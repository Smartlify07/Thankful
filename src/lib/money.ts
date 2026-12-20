/**
 * Bachs money crosses the API as a decimal string at the currency's precision
 * ("500.00"), never as minor units. Thankful keeps kobo internally (the orders
 * table and the seal guard compare whole kobo), so every provider boundary
 * converts with these two helpers.
 */

const MONEY_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/

/** "500.00" → 50000. Rejects anything that is not a plain decimal amount. */
export function parseMoneyToMinor(value: string): number {
  const match = MONEY_PATTERN.exec(value.trim())
  if (!match) throw new Error(`Unsupported money value: ${value}`)
  const [, whole, fraction = ''] = match
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(minor)) {
    throw new Error(`Money value is too large: ${value}`)
  }
  return minor
}

/** 50000 → "500.00". The only shape Bachs ever receives. */
export function formatMinorAsMoney(minor: number): string {
  if (!Number.isSafeInteger(minor) || minor < 0) {
    throw new Error(`Unsupported minor amount: ${minor}`)
  }
  const whole = Math.floor(minor / 100)
  const fraction = String(minor % 100).padStart(2, '0')
  return `${whole}.${fraction}`
}
