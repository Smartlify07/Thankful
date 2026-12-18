export const INK_STAMP_IDS = [
  'smiley',
  'heart',
  'star',
  'flower',
  'thankyou',
  'bolt',
] as const

export const LUXE_STAMP_IDS = [
  'wax-heart',
  'wax-star',
  'foil-love',
  'postmark',
  'critter-postage',
] as const

export const STAMP_IDS = [...INK_STAMP_IDS, ...LUXE_STAMP_IDS] as const

export type InkStampId = (typeof INK_STAMP_IDS)[number]
export type LuxeStampId = (typeof LUXE_STAMP_IDS)[number]
export type StampId = (typeof STAMP_IDS)[number]

/** Free ink stamps allowed on one sheet. */
export const MAX_FREE_STAMPS = 3

/** Practical cap on all stamps placed on one sheet (paid included). */
export const MAX_STAMPS = 24

export const STAMP_LABELS: Record<StampId, string> = {
  smiley: 'Smiley',
  heart: 'Heart',
  star: 'Star',
  flower: 'Flower',
  thankyou: 'Thank you',
  bolt: 'Lightning bolt',
  'wax-heart': 'Heart wax seal',
  'wax-star': 'Star wax seal',
  'foil-love': 'With love foil',
  postmark: 'Date postmark',
  'critter-postage': 'Critter postage',
}

const INK_SET: ReadonlySet<string> = new Set<string>(INK_STAMP_IDS)
const LUXE_SET: ReadonlySet<string> = new Set<string>(LUXE_STAMP_IDS)
const STAMP_SET: ReadonlySet<string> = new Set<string>(STAMP_IDS)

export function isInkStamp(value: unknown): value is InkStampId {
  return typeof value === 'string' && INK_SET.has(value)
}

export function isLuxeStamp(value: unknown): value is LuxeStampId {
  return typeof value === 'string' && LUXE_SET.has(value)
}

export function isStampId(value: unknown): value is StampId {
  return typeof value === 'string' && STAMP_SET.has(value)
}
