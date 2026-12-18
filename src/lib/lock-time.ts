export const LOCK_MIN_AHEAD_MS = 5 * 60 * 1000
export const LOCK_MAX_AHEAD_MS = 365 * 24 * 60 * 60 * 1000

/** Returns why a lock time cannot be used, or null when it is fine. */
export function lockTimeProblem(
  iso: string | null | undefined,
  now = Date.now(),
): string | null {
  if (!iso) return null
  const ms = Date.parse(iso)
  if (!Number.isFinite(ms)) return 'That opening time could not be read. Pick it again.'
  if (ms < now + LOCK_MIN_AHEAD_MS) {
    return 'Pick an opening time at least 5 minutes from now.'
  }
  if (ms > now + LOCK_MAX_AHEAD_MS) return 'Pick an opening time within the next year.'
  return null
}

export function isLockedUntil(iso: string | null | undefined, now = Date.now()): boolean {
  if (!iso) return false
  const ms = Date.parse(iso)
  return Number.isFinite(ms) && ms > now
}

/** "Fri 18 Dec · 7:00 am" in the viewer's own timezone. */
export function formatLockTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const day = date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
  const time = date.toLocaleTimeString('en-GB', {
    hour: 'numeric',
    minute: '2-digit',
  })
  return `${day} · ${time}`
}

/** Tomorrow at 07:00 local time: the first value offered by the lock picker. */
export function defaultLockTime(now = new Date()): Date {
  const next = new Date(now)
  next.setDate(next.getDate() + 1)
  next.setHours(7, 0, 0, 0)
  return next
}

/** Value for an `<input type="datetime-local">` (local wall time, no zone). */
export function toDateTimeLocalValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}
