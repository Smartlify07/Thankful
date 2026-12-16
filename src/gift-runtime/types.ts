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
] as const

export type StickerId = (typeof STICKER_IDS)[number]

export const SHEET_STYLES = ['classic', 'ruled', 'taped'] as const

export type SheetStyle = (typeof SHEET_STYLES)[number]

/** The scene has eight home slots around the box, one per sticker id. */
export const MAX_STICKERS = STICKER_IDS.length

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
}

export interface ResolvedGiftDesign {
  sheet: SheetStyle
  stickers: Array<StickerId>
}

export interface GiftPayload {
  recipientName: string
  senderName: string
  body: string
  design?: GiftDesign
  createdAt?: string
}
