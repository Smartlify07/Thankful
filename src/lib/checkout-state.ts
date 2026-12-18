import { ORDER_REFERENCE_PATTERN } from './occasions'

export const PENDING_CHECKOUT_KEY = 'thankful:pending-checkout:v1'
export const CHECKOUT_EMAIL_KEY = 'thankful:checkout-email:v1'
/** A payment that was never confirmed is forgotten after a day. */
export const PENDING_CHECKOUT_TTL_MS = 24 * 60 * 60 * 1000

export type PendingCheckout = {
  reference: string
  draftId: string
  createdAt: number
}

/** The few Storage methods we use, so tests can pass a plain object. */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** localStorage when it exists (never during SSR, never in locked-down modes). */
export function browserStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function readPendingCheckout(
  storage: StorageLike | null,
  now = Date.now(),
): PendingCheckout | null {
  const raw = storage?.getItem(PENDING_CHECKOUT_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<PendingCheckout>
    if (
      typeof parsed.reference !== 'string' ||
      !ORDER_REFERENCE_PATTERN.test(parsed.reference) ||
      typeof parsed.draftId !== 'string' ||
      typeof parsed.createdAt !== 'number' ||
      now - parsed.createdAt > PENDING_CHECKOUT_TTL_MS
    ) {
      return null
    }
    return {
      reference: parsed.reference,
      draftId: parsed.draftId,
      createdAt: parsed.createdAt,
    }
  } catch {
    return null
  }
}

export function writePendingCheckout(
  storage: StorageLike | null,
  pending: PendingCheckout,
): void {
  storage?.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(pending))
}

export function clearPendingCheckout(storage: StorageLike | null): void {
  storage?.removeItem(PENDING_CHECKOUT_KEY)
}

export function readCheckoutEmail(storage: StorageLike | null): string {
  return storage?.getItem(CHECKOUT_EMAIL_KEY) ?? ''
}

export function writeCheckoutEmail(storage: StorageLike | null, email: string): void {
  storage?.setItem(CHECKOUT_EMAIL_KEY, email)
}
