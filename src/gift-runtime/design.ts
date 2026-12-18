import type {
  GiftPayload,
  ResolvedGiftDesign,
  SheetStyle,
  StickerId,
} from './types'
import { giftOccasionKit, isGiftOccasionId } from './occasions'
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
 * Unknown sheet styles fall back to the default; a known occasion picks the
 * default stickers when the sender chose none; unknown occasions are dropped.
 */
export function resolveDesign(design: unknown): ResolvedGiftDesign {
  const source =
    design !== null && typeof design === 'object'
      ? (design as { sheet?: unknown; stickers?: unknown; occasion?: unknown })
      : {}

  const sheet: SheetStyle = isSheetStyle(source.sheet)
    ? source.sheet
    : DEFAULT_SHEET

  const occasion = isGiftOccasionId(source.occasion) ? source.occasion : null

  const stickers: Array<StickerId> = []
  const seen = new Set<StickerId>()
  if (Array.isArray(source.stickers)) {
    for (const item of source.stickers as Array<unknown>) {
      if (isStickerId(item) && !seen.has(item)) {
        seen.add(item)
        stickers.push(item)
        if (stickers.length >= MAX_STICKERS) break
      }
    }
  }

  if (stickers.length === 0) {
    const fallback: ReadonlyArray<StickerId> = occasion
      ? giftOccasionKit(occasion).stickers
      : DEFAULT_STICKERS
    for (const id of fallback.slice(0, MAX_STICKERS)) {
      if (!seen.has(id)) {
        seen.add(id)
        stickers.push(id)
      }
    }
  }

  return occasion ? { sheet, stickers, occasion } : { sheet, stickers }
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

  if (
    typeof source.opensAt === 'string' &&
    Number.isFinite(Date.parse(source.opensAt))
  ) {
    payload.opensAt = source.opensAt
  }

  return payload
}
