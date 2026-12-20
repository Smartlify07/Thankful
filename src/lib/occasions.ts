import { z } from 'zod'
import type { StickerId } from './contracts'
import { isLuxeStamp } from './stamps'

export const OCCASION_IDS = [
  'birthday',
  'wedding',
  'graduation',
  'newbaby',
] as const

export type OccasionId = (typeof OCCASION_IDS)[number]

export const occasionSchema = z.enum(OCCASION_IDS)

/** ₦500: an occasion box or a time lock on one note. */
export const PREMIUM_PRICE_NAIRA = 500
export const PREMIUM_PRICE_KOBO = PREMIUM_PRICE_NAIRA * 100
/** ₦200: unlocks the wax & foil stamp set for one note. */
export const PAID_STAMP_PRICE_NAIRA = 200
/** ₦500: up to three pictures on one note. */
export const PHOTO_PRICE_NAIRA = 500
export const PREMIUM_CURRENCY = 'NGN'

/** Our order reference: URL-safe and unique per provider account. */
export const ORDER_REFERENCE_PATTERN = /^tk-[0-9a-f]{32}$/

export type OccasionKit = {
  id: OccasionId
  label: string
  /** Tailwind class for the washi tape and tags (a semantic token, never a hex). */
  tapeClass: string
  blurb: string
  /** Stickers on the recipient's box, in scene-slot order. */
  stickers: ReadonlyArray<StickerId>
  /** Stickers that dress the composer sheet. */
  dressing: ReadonlyArray<StickerId>
  /** The sticker that badges the box and the tray button. */
  icon: StickerId
}

export const OCCASIONS: ReadonlyArray<OccasionKit> = [
  {
    id: 'birthday',
    label: 'Birthday',
    tapeClass: '[--paper-tape-color:var(--coral)]',
    blurb: 'A coral box with cake, balloons and a bigger burst of confetti.',
    stickers: ['cake', 'balloon', 'candle', 'star', 'smiley', 'bolt'],
    dressing: ['cake', 'balloon', 'star'],
    icon: 'cake',
  },
  {
    id: 'wedding',
    label: 'Wedding',
    tapeClass: '[--paper-tape-color:var(--cobalt)]',
    blurb: 'A cream box tied with a cobalt ribbon and rings.',
    stickers: ['rings', 'heart', 'flower', 'moon', 'star', 'leaf'],
    dressing: ['rings', 'heart', 'flower'],
    icon: 'rings',
  },
  {
    id: 'graduation',
    label: 'Graduation',
    tapeClass: '[--paper-tape-color:var(--mint)]',
    blurb: 'A mint box with a cap and a scroll on top.',
    stickers: ['cap', 'scroll', 'star', 'bolt', 'flower', 'smiley'],
    dressing: ['cap', 'scroll', 'bolt'],
    icon: 'cap',
  },
  {
    id: 'newbaby',
    label: 'New baby',
    tapeClass: '[--paper-tape-color:var(--sky)]',
    blurb: 'A sky box with a pram, clouds and a moon.',
    stickers: ['pram', 'cloud', 'moon', 'heart', 'star', 'leaf'],
    dressing: ['pram', 'moon', 'heart'],
    icon: 'pram',
  },
]

export function isOccasionId(value: unknown): value is OccasionId {
  return occasionSchema.safeParse(value).success
}

export function getOccasion(
  id: OccasionId | null | undefined,
): OccasionKit | null {
  return OCCASIONS.find((kit) => kit.id === id) ?? null
}

export type NoteQuoteInput = {
  design?: {
    occasion?: unknown
    stamps?: unknown
    photos?: unknown
    [key: string]: unknown
  } | null
  opensAt?: string | null
}

export type NoteQuote = {
  boxNaira: number
  stampsNaira: number
  photosNaira: number
  totalNaira: number
  totalKobo: number
}

/**
 * What a note costs, derived only from what it carries:
 * ₦500 for an occasion box (or time lock), ₦200 for any paid stamp,
 * ₦500 for any pictures. Extras add up on one note.
 */
export function quoteNote(input: NoteQuoteInput): NoteQuote {
  const design = input.design ?? {}
  const boxNaira = design.occasion || input.opensAt ? PREMIUM_PRICE_NAIRA : 0

  const stamps = Array.isArray(design.stamps) ? design.stamps : []
  const hasLuxeStamp = stamps.some(
    (item) =>
      item !== null &&
      typeof item === 'object' &&
      isLuxeStamp((item as { stamp?: unknown }).stamp),
  )
  const stampsNaira = hasLuxeStamp ? PAID_STAMP_PRICE_NAIRA : 0
  const photosNaira =
    Array.isArray(design.photos) && design.photos.length > 0
      ? PHOTO_PRICE_NAIRA
      : 0

  const totalNaira = boxNaira + stampsNaira + photosNaira
  return {
    boxNaira,
    stampsNaira,
    photosNaira,
    totalNaira,
    totalKobo: totalNaira * 100,
  }
}

/** A note is premium when it carries any paid extra (box, lock, stamps, photos). */
export function isPremiumNote(input: NoteQuoteInput): boolean {
  return quoteNote(input).totalNaira > 0
}

export function formatNaira(naira: number): string {
  return `₦${naira.toLocaleString('en-NG')}`
}
