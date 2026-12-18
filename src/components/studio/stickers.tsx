import { OCCASION_STICKER_MARKS } from '@/components/studio/sticker-marks-occasions'
import { STICKER_MARKS } from '@/components/studio/sticker-marks'

export const STICKER_NAMES = [
  'smiley',
  'bolt',
  'heart',
  'flower',
  'star',
  'leaf',
  'moon',
  'gift',
  'cake',
  'balloon',
  'candle',
  'rings',
  'cap',
  'scroll',
  'pram',
  'cloud',
] as const

export type StickerName = (typeof STICKER_NAMES)[number]

export const STICKER_COLORS = {
  coral: 'var(--coral)',
  butter: 'var(--butter)',
  mint: 'var(--mint)',
  sky: 'var(--sky)',
  cobalt: 'var(--cobalt)',
  paper: 'var(--paper)',
} as const

export type StickerColor = keyof typeof STICKER_COLORS

export const STICKER_DEFAULT_COLORS: Record<StickerName, StickerColor> = {
  smiley: 'coral',
  bolt: 'butter',
  heart: 'sky',
  flower: 'mint',
  star: 'butter',
  leaf: 'mint',
  moon: 'sky',
  gift: 'coral',
  cake: 'butter',
  balloon: 'coral',
  candle: 'butter',
  rings: 'paper',
  cap: 'mint',
  scroll: 'mint',
  pram: 'sky',
  cloud: 'sky',
}

/** Draws one sticker's ink mark inside a 48×48 viewBox (classic or occasion). */
export function StickerMark({ name }: { name: StickerName }) {
  return <>{STICKER_MARKS[name] ?? OCCASION_STICKER_MARKS[name]}</>
}
