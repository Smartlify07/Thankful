import { generateOwnerKey, isOwnerKeyFormat } from './owner-key'

const STORAGE_KEY = 'thankful:owner-key:v1'

let cached: string | null = null

/**
 * Returns this device's secret owner key, creating and storing one on first
 * use. Returns null during SSR or when storage is unavailable.
 */
export function readOwnerKey(): string | null {
  if (cached) return cached
  if (typeof window === 'undefined') return null

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored && isOwnerKeyFormat(stored)) {
      cached = stored
      return stored
    }
    const fresh = generateOwnerKey()
    window.localStorage.setItem(STORAGE_KEY, fresh)
    cached = fresh
    return fresh
  } catch {
    return null
  }
}
