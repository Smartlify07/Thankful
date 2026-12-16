import type {
  GiftPayload,
  ResolvedGiftDesign,
  SheetStyle,
  StickerId,
} from './types'
import {
  DEFAULT_SHEET,
  DEFAULT_STICKERS,
  MAX_STICKERS,
  SHEET_STYLES,
  STICKER_IDS,
} from './types'

const SHEET_SET: ReadonlySet<string> = new Set<string>(SHEET_STYLES)
const STICKER_SET: ReadonlySet<string> = new Set<string>(STICKER_IDS)

export function isSheetStyle(value: unknown): value is SheetStyle {
  return typeof value === 'string' && SHEET_SET.has(value)
}

export function isStickerId(value: unknown): value is StickerId {
  return typeof value === 'string' && STICKER_SET.has(value)
}

/**
 * Turns any untrusted design input into a safe, render-ready design.
 * Unknown sheet styles fall back to the default; missing, empty or entirely
 * invalid sticker lists fall back to the default sticker set. Valid sticker
 * lists are kept in order, de-duplicated and capped at the eight scene slots.
 */
export function resolveDesign(design: unknown): ResolvedGiftDesign {
  const source =
    design !== null && typeof design === 'object'
      ? (design as { sheet?: unknown; stickers?: unknown })
      : {}

  const sheet: SheetStyle = isSheetStyle(source.sheet)
    ? source.sheet
    : DEFAULT_SHEET

  const stickers: Array<StickerId> = []
  if (Array.isArray(source.stickers)) {
    const seen = new Set<StickerId>()
    for (const item of source.stickers as Array<unknown>) {
      if (isStickerId(item) && !seen.has(item)) {
        seen.add(item)
        stickers.push(item)
        if (stickers.length >= MAX_STICKERS) break
      }
    }
  }

  if (stickers.length === 0) {
    for (const id of DEFAULT_STICKERS) stickers.push(id)
  }

  return { sheet, stickers }
}

/**
 * Coerces any untrusted payload into the canonical shape that is both
 * rendered and embedded in the document's JSON script tag.
 */
export function normalizeGiftPayload(input: unknown): GiftPayload {
  const source =
    input !== null && typeof input === 'object'
      ? (input as Partial<GiftPayload>)
      : {}

  const payload: GiftPayload = {
    recipientName:
      typeof source.recipientName === 'string' ? source.recipientName : '',
    senderName: typeof source.senderName === 'string' ? source.senderName : '',
    body: typeof source.body === 'string' ? source.body : '',
    design: resolveDesign(source.design),
  }

  if (typeof source.createdAt === 'string' && source.createdAt.length > 0) {
    payload.createdAt = source.createdAt
  }

  return payload
}
