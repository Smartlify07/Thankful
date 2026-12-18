import { z } from 'zod'
import type { StickerId } from './contracts'

export const OCCASION_IDS = ['birthday', 'wedding', 'graduation', 'newbaby'] as const

export type OccasionId = (typeof OCCASION_IDS)[number]

export const occasionSchema = z.enum(OCCASION_IDS)

/** One premium seal costs ₦500. Paystack charges in kobo, so ₦500 is 50,000. */
export const PREMIUM_PRICE_NAIRA = 500
export const PREMIUM_PRICE_KOBO = PREMIUM_PRICE_NAIRA * 100
export const PREMIUM_CURRENCY = 'NGN'

/** Paystack references allow only `-`, `.` and alphanumerics. */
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
    tapeClass: 'bg-coral',
    blurb: 'A coral box with cake, balloons and a bigger burst of confetti.',
    stickers: ['cake', 'balloon', 'candle', 'star', 'smiley', 'bolt'],
    dressing: ['cake', 'balloon', 'star'],
    icon: 'cake',
  },
  {
    id: 'wedding',
    label: 'Wedding',
    tapeClass: 'bg-cobalt',
    blurb: 'A cream box tied with a cobalt ribbon and rings.',
    stickers: ['rings', 'heart', 'flower', 'moon', 'star', 'leaf'],
    dressing: ['rings', 'heart', 'flower'],
    icon: 'rings',
  },
  {
    id: 'graduation',
    label: 'Graduation',
    tapeClass: 'bg-mint',
    blurb: 'A mint box with a cap and a scroll on top.',
    stickers: ['cap', 'scroll', 'star', 'bolt', 'flower', 'smiley'],
    dressing: ['cap', 'scroll', 'bolt'],
    icon: 'cap',
  },
  {
    id: 'newbaby',
    label: 'New baby',
    tapeClass: 'bg-sky',
    blurb: 'A sky box with a pram, clouds and a moon.',
    stickers: ['pram', 'cloud', 'moon', 'heart', 'star', 'leaf'],
    dressing: ['pram', 'moon', 'heart'],
    icon: 'pram',
  },
]

export function isOccasionId(value: unknown): value is OccasionId {
  return occasionSchema.safeParse(value).success
}

export function getOccasion(id: OccasionId | null | undefined): OccasionKit | null {
  return OCCASIONS.find((kit) => kit.id === id) ?? null
}

/** A note is premium when it wears an occasion box or is locked in time. */
export function isPremiumNote(input: {
  design?: { occasion?: unknown; [key: string]: unknown } | null
  opensAt?: string | null
}): boolean {
  return Boolean(input.design?.occasion) || input.opensAt != null
}

export function formatNaira(naira: number): string {
  return `₦${naira.toLocaleString('en-NG')}`
}
