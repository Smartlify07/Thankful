const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** A gift is shut only while its opening time is in the future. */
export function isLockedAt(opensAtMs: number, nowMs: number): boolean {
  return Number.isFinite(opensAtMs) && opensAtMs > nowMs
}

/** "Opens in 2 days 2h", "Opens in 2h 05m" or "Opens in 03m 02s". */
export function formatLockEta(opensAtMs: number, nowMs: number): string {
  const remaining = opensAtMs - nowMs
  if (remaining <= 0) return 'Open now'
  const days = Math.floor(remaining / DAY)
  const hours = Math.floor((remaining % DAY) / HOUR)
  const minutes = Math.floor((remaining % HOUR) / MINUTE)
  const seconds = Math.floor((remaining % MINUTE) / 1000)
  const pad = (value: number) => String(value).padStart(2, '0')
  if (days > 0) {
    const dayWord = days === 1 ? 'day' : 'days'
    return `Opens in ${days} ${dayWord}${hours > 0 ? ` ${hours}h` : ''}`
  }
  if (hours > 0) return `Opens in ${hours}h ${pad(minutes)}m`
  return `Opens in ${pad(minutes)}m ${pad(seconds)}s`
}

/** "25 Dec · 12:00 am" in the reader's own timezone and language. */
export function formatLockWhen(opensAtMs: number): string {
  const date = new Date(opensAtMs)
  try {
    const day = date.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
    })
    const time = date.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    })
    return `${day} · ${time}`
  } catch {
    return ''
  }
}
