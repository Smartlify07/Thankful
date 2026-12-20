import type { StorageLike } from './checkout-state'
import { generateOwnerKey, isOwnerKeyFormat } from './owner-key'

export const PENDING_SIGN_IN_KEY = 'thankful:pending-sign-in:v1'
export const PENDING_SIGN_IN_TTL_MS = 15 * 60 * 1000

/** A sign-in link that was requested but not confirmed yet. */
export type PendingSignIn = {
  /** The requesting tab's polling secret (never sent by email). */
  secret: string
  email: string
  createdAt: number
}

export function newPendingSecret(): string {
  return generateOwnerKey()
}

export function readPendingSignIn(
  storage: StorageLike | null,
  now = Date.now(),
): PendingSignIn | null {
  const raw = storage?.getItem(PENDING_SIGN_IN_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<PendingSignIn>
    if (
      typeof parsed.secret !== 'string' ||
      !isOwnerKeyFormat(parsed.secret) ||
      typeof parsed.email !== 'string' ||
      typeof parsed.createdAt !== 'number' ||
      now - parsed.createdAt > PENDING_SIGN_IN_TTL_MS
    ) {
      return null
    }
    return {
      secret: parsed.secret,
      email: parsed.email,
      createdAt: parsed.createdAt,
    }
  } catch {
    return null
  }
}

export function writePendingSignIn(
  storage: StorageLike | null,
  pending: PendingSignIn,
): void {
  storage?.setItem(PENDING_SIGN_IN_KEY, JSON.stringify(pending))
}

export function clearPendingSignIn(storage: StorageLike | null): void {
  storage?.removeItem(PENDING_SIGN_IN_KEY)
}
