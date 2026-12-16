export const RATE_LIMIT_MAX = 30
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000
export const RATE_LIMIT_CODE = 'RATE_LIMITED'
export const RATE_LIMIT_MESSAGE =
  'Too many notes sent from this device this hour. Try again soon.'

/** Thrown when a device key exceeds the hourly note-creation budget. */
export class RateLimitError extends Error {
  readonly code = RATE_LIMIT_CODE

  constructor(message = RATE_LIMIT_MESSAGE) {
    super(message)
    this.name = 'RateLimitError'
  }
}

export function isRateLimited(recentCount: number): boolean {
  return recentCount >= RATE_LIMIT_MAX
}

export function rateLimitWindowStart(now = Date.now()): Date {
  return new Date(now - RATE_LIMIT_WINDOW_MS)
}
