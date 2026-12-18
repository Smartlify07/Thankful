import type { GiftOccasionId } from './occasions'

/**
 * Shared types and constants for the Thankful gift runtime.
 *
 * Everything under `src/gift-runtime/` is dependency-free vanilla TS/CSS/SVG.
 * It is bundled by `scripts/build-gift-runtime.mjs` and inlined into a single
 * self-contained HTML document by `renderGiftHtml(payload)`.
 */

export const STICKER_IDS = [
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

export type StickerId = (typeof STICKER_IDS)[number]

export const SHEET_STYLES = ['classic', 'ruled', 'taped'] as const

export type SheetStyle = (typeof SHEET_STYLES)[number]

/** The scene has eight sticker slots around the box (`.s1` … `.s8`). */
export const MAX_STICKERS = 8

/** Default sheet: cream paper with cobalt ruled lines + butter washi tape. */
export const DEFAULT_SHEET: SheetStyle = 'taped'

/** Tasteful default set: the full palette (coral / mint / sky / butter). */
export const DEFAULT_STICKERS: ReadonlyArray<StickerId> = [
  'smiley',
  'bolt',
  'heart',
  'flower',
  'star',
  'leaf',
]

export interface GiftDesign {
  sheet?: SheetStyle
  stickers?: Array<StickerId>
  /** An occasion box recolours the scene and badges the box. */
  occasion?: GiftOccasionId
}

export interface ResolvedGiftDesign {
  sheet: SheetStyle
  stickers: Array<StickerId>
  occasion?: GiftOccasionId
}

export interface GiftPayload {
  recipientName: string
  senderName: string
  body: string
  design?: GiftDesign
  createdAt?: string
  /** When set (and still in the future), the box stays shut until then. */
  opensAt?: string
}
