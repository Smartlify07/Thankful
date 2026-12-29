import { z } from 'zod'
import type { StickerId } from './contracts'

export const OCCASION_IDS = [
  'birthday',
  'wedding',
  'graduation',
  'newbaby',
] as const

export type OccasionId = (typeof OCCASION_IDS)[number]

export const occasionSchema = z.enum(OCCASION_IDS)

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
