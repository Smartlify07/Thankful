import type { GiftOccasionId } from './occasions'
import type { StampId } from './stamps'

/**
 * Shared types and constants for the Thankful gift runtime.
 *
 * Everything under `src/gift-runtime/` is bundled into one self-contained
 * document (vanilla TS/CSS/SVG plus three.js for the 3D gift box): no external
 * URLs, no network. It is bundled by `scripts/build-gift-runtime.mjs` and
 * inlined into a single self-contained HTML document by `renderGiftHtml()`.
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

export interface StampPlacement {
  id: string
  stamp: StampId
  x: number
  y: number
  r: number
}

export interface PhotoPlacement {
  id: string
  x: number
  y: number
  w: number
  r: number
  aspect: number
}

export interface GiftPhoto {
  id: string
  dataUrl: string
}

export interface GiftDesign {
  sheet?: SheetStyle
  stickers?: Array<StickerId>
  /** An occasion box recolours the scene and badges the box. */
  occasion?: GiftOccasionId
  stamps?: Array<StampPlacement>
  photos?: Array<PhotoPlacement>
}

export interface ResolvedGiftDesign {
  sheet: SheetStyle
  stickers: Array<StickerId>
  occasion?: GiftOccasionId
  stamps: Array<StampPlacement>
  photos: Array<PhotoPlacement>
}

export interface GiftPayload {
  recipientName: string
  senderName: string
  body: string
  design?: GiftDesign
  /** Processed picture bytes that match `design.photos` ids. */
  photos?: Array<GiftPhoto>
  createdAt?: string
  /** When set (and still in the future), the box stays shut until then. */
  opensAt?: string
}
