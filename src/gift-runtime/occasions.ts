import type { StickerId } from './types'

/**
 * Occasion kits for the gift scene. Kept in step with `src/lib/occasions.ts`
 * (a unit test compares the two) because the runtime is dependency-free and
 * cannot import from the app.
 */

export const GIFT_OCCASION_IDS = [
  'birthday',
  'wedding',
  'graduation',
  'newbaby',
] as const

export type GiftOccasionId = (typeof GIFT_OCCASION_IDS)[number]

export interface GiftOccasionKit {
  /** Stickers on the box when the sender chose none of their own. */
  stickers: ReadonlyArray<StickerId>
  /** Sticker badged on the front face of the box. */
  badge: StickerId
  /** Confetti colours for the open. */
  confetti: ReadonlyArray<string>
}

/** Confetti pieces for an occasion box open. The classic box bursts 18. */
export const OCCASION_CONFETTI_COUNT = 34

const KITS: Record<GiftOccasionId, GiftOccasionKit> = {
  birthday: {
    stickers: ['cake', 'balloon', 'candle', 'star', 'smiley', 'bolt'],
    badge: 'cake',
    confetti: ['#FF5A4A', '#FFD34E', '#FFF7E8', '#74E0B5', '#FFE16B'],
  },
  wedding: {
    stickers: ['rings', 'heart', 'flower', 'moon', 'star', 'leaf'],
    badge: 'rings',
    confetti: ['#FFFDF6', '#2F55E8', '#FFD34E', '#62C8FF', '#FFE16B'],
  },
  graduation: {
    stickers: ['cap', 'scroll', 'star', 'bolt', 'flower', 'smiley'],
    badge: 'cap',
    confetti: ['#74E0B5', '#17141C', '#FFD34E', '#FFF7E8', '#62C8FF'],
  },
  newbaby: {
    stickers: ['pram', 'cloud', 'moon', 'heart', 'star', 'leaf'],
    badge: 'pram',
    confetti: ['#62C8FF', '#FF5A4A', '#FFD34E', '#FFFDF6', '#74E0B5'],
  },
}

const OCCASION_SET: ReadonlySet<string> = new Set<string>(GIFT_OCCASION_IDS)

export function isGiftOccasionId(value: unknown): value is GiftOccasionId {
  return typeof value === 'string' && OCCASION_SET.has(value)
}

export function giftOccasionKit(id: GiftOccasionId): GiftOccasionKit {
  return KITS[id]
}
