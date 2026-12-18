import type {
  GiftPayload,
  GiftPhoto,
  PhotoPlacement,
  ResolvedGiftDesign,
  SheetStyle,
  StampPlacement,
  StickerId,
} from './types'
import { giftOccasionKit, isGiftOccasionId } from './occasions'
import { isGiftPhotoDataUrl, MAX_PHOTOS } from './photos'
import { MAX_FREE_STAMPS, MAX_STAMPS, isInkStamp, isStampId } from './stamps'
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function finiteInRange(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback
}

function cleanId(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 && value.length <= 64
    ? value
    : null
}

function resolveStamps(value: unknown): StampPlacement[] {
  if (!Array.isArray(value)) return []
  const stamps: StampPlacement[] = []
  const seen = new Set<string>()
  let inkCount = 0
  for (const item of value) {
    if (stamps.length >= MAX_STAMPS) break
    if (!isRecord(item) || !isStampId(item.stamp)) continue
    const id = cleanId(item.id)
    if (!id || seen.has(id)) continue
    if (isInkStamp(item.stamp)) {
      if (inkCount >= MAX_FREE_STAMPS) continue
      inkCount += 1
    }
    seen.add(id)
    stamps.push({
      id,
      stamp: item.stamp,
      x: finiteInRange(item.x, 0, 1, 0.5),
      y: finiteInRange(item.y, 0, 1, 0.5),
      r: finiteInRange(item.r, -45, 45, 0),
    })
  }
  return stamps
}

function resolvePhotos(value: unknown): PhotoPlacement[] {
  if (!Array.isArray(value)) return []
  const photos: PhotoPlacement[] = []
  const seen = new Set<string>()
  for (const item of value) {
    if (photos.length >= MAX_PHOTOS) break
    if (!isRecord(item)) continue
    const id = cleanId(item.id)
    if (!id || seen.has(id)) continue
    seen.add(id)
    photos.push({
      id,
      x: finiteInRange(item.x, 0, 1, 0.5),
      y: finiteInRange(item.y, 0, 1, 0.5),
      w: finiteInRange(item.w, 0.12, 0.85, 0.45),
      r: finiteInRange(item.r, -180, 180, 0),
      aspect: finiteInRange(item.aspect, 0.2, 5, 1.5),
    })
  }
  return photos
}

function resolvePhotoData(
  value: unknown,
  allowedIds: ReadonlySet<string>,
): GiftPhoto[] {
  if (!Array.isArray(value)) return []
  const photos: GiftPhoto[] = []
  const seen = new Set<string>()
  for (const item of value) {
    if (photos.length >= MAX_PHOTOS) break
    if (!isRecord(item)) continue
    const id = cleanId(item.id)
    if (
      !id ||
      seen.has(id) ||
      !allowedIds.has(id) ||
      !isGiftPhotoDataUrl(item.dataUrl)
    ) {
      continue
    }
    seen.add(id)
    photos.push({ id, dataUrl: item.dataUrl })
  }
  return photos
}

/**
 * Turns any untrusted design input into a safe, render-ready design.
 * Unknown sheet styles fall back to the default; a known occasion picks the
 * default stickers when the sender chose none of their own; unknown occasions
 * are dropped; stamps and photos are clamped and capped.
 */
export function resolveDesign(design: unknown): ResolvedGiftDesign {
  const source = isRecord(design) ? design : {}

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

  const stamps = resolveStamps(source.stamps)
  const photos = resolvePhotos(source.photos)

  return occasion
    ? { sheet, stickers, occasion, stamps, photos }
    : { sheet, stickers, stamps, photos }
}

/**
 * Coerces any untrusted payload into the canonical shape that is both
 * rendered and embedded in the document's JSON script tag.
 */
export function normalizeGiftPayload(input: unknown): GiftPayload {
  const source = isRecord(input) ? input : {}
  const design = resolveDesign(source.design)

  const payload: GiftPayload = {
    recipientName:
      typeof source.recipientName === 'string' ? source.recipientName : '',
    senderName: typeof source.senderName === 'string' ? source.senderName : '',
    body: typeof source.body === 'string' ? source.body : '',
    design,
  }

  if (design.photos.length > 0) {
    const allowed = new Set(design.photos.map((photo) => photo.id))
    const photos = resolvePhotoData(source.photos, allowed)
    if (photos.length > 0) {
      payload.photos = photos
      const withData = new Set(photos.map((photo) => photo.id))
      design.photos = design.photos.filter((photo) => withData.has(photo.id))
    } else {
      design.photos = []
    }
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
