import { normalizeDraft } from './draft-schema'
import type { Draft } from './draft-schema'

export const ACTIVE_DRAFT_KEY = 'thankful:active-draft:v1'

/** The few Storage methods we use, so tests can pass a plain object. */
export type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/**
 * Synchronous snapshot of the sheet being written, so a reload (for example
 * returning from Paystack) paints the note on the first frame instead of a
 * blank sheet while IndexedDB opens. IndexedDB stays the source of truth.
 */
export function readActiveDraft(storage: DraftStorage | null): Draft | null {
  const raw = storage?.getItem(ACTIVE_DRAFT_KEY)
  if (!raw) return null
  try {
    return normalizeDraft(JSON.parse(raw))
  } catch {
    return null
  }
}

export function writeActiveDraft(
  storage: DraftStorage | null,
  draft: Draft,
): boolean {
  if (!storage) return false
  const save = (value: Draft) => {
    storage.setItem(ACTIVE_DRAFT_KEY, JSON.stringify(value))
    return true
  }
  try {
    return save(draft)
  } catch {
    if (!draft.photoData) return false
  }
  // Photos can blow the quota; the text + placements still restore instantly
  // and the bytes are merged back from IndexedDB a moment later.
  try {
    const lean: Draft = { ...draft }
    delete lean.photoData
    return save(lean)
  } catch {
    return false
  }
}

export function clearActiveDraft(storage: DraftStorage | null): void {
  try {
    storage?.removeItem(ACTIVE_DRAFT_KEY)
  } catch {
    // Storage can be blocked; nothing to clear then.
  }
}
