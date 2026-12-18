import { z } from 'zod'
import {
  DEFAULT_GIFT_DESIGN,
  MAX_BODY,
  MAX_RECIPIENT_NAME,
  MAX_SENDER_NAME,
  STICKER_IDS,
  giftDesignSchema,
  photoPlacementSchema,
  sheetStyleSchema,
  stampPlacementSchema,
} from './contracts'
import type {
  GiftDesign,
  PhotoPlacement,
  StampPlacement,
  StickerId,
} from './contracts'
import { MAX_PHOTO_DATA_URL, MAX_PHOTOS, isPhotoDataUrl } from './photos'
import { MAX_FREE_STAMPS, MAX_STAMPS, isInkStamp } from './stamps'
import { occasionSchema } from './occasions'

export const DRAFT_LIMITS = {
  name: MAX_RECIPIENT_NAME,
  body: MAX_BODY,
  stickers: 24,
  stickerId: 32,
  stamps: MAX_STAMPS,
  freeStamps: MAX_FREE_STAMPS,
  photos: MAX_PHOTOS,
} as const

export const SHEET_KINDS = ['classic', 'ruled', 'taped'] as const
export type SheetKind = (typeof SHEET_KINDS)[number]

export const sheetSchema = sheetStyleSchema
export { giftDesignSchema }
export type { GiftDesign }

const nameField = z.string().max(MAX_SENDER_NAME)
const bodyField = z.string().max(MAX_BODY)
const isoField = z.iso.datetime()

const photoDataField = z
  .record(z.uuid(), z.string().max(MAX_PHOTO_DATA_URL).refine(isPhotoDataUrl))
  .refine(
    (data) => Object.keys(data).length <= MAX_PHOTOS,
    `Keep up to ${MAX_PHOTOS} photos.`,
  )

export const draftSchema = z.object({
  id: z.uuid(),
  recipientName: nameField.default(''),
  senderName: nameField.default(''),
  body: bodyField.default(''),
  design: giftDesignSchema.default(() => ({ ...DEFAULT_GIFT_DESIGN })),
  /** Local photo bytes for the placements in `design.photos`. */
  photoData: photoDataField.optional(),
  /** When set, the box stays shut until this time. */
  opensAt: isoField.optional(),
  createdAt: isoField,
  updatedAt: isoField,
})

export type Draft = z.infer<typeof draftSchema>

export function createEmptyDraft(): Draft {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    recipientName: '',
    senderName: '',
    body: '',
    design: { sheet: 'classic', stickers: [] },
    createdAt: now,
    updatedAt: now,
  }
}

/** Deep copy of the mutable design/photo pieces so drafts never share arrays. */
export function cloneDraft(draft: Draft): Draft {
  const design: GiftDesign = {
    ...draft.design,
    stickers: [...draft.design.stickers],
  }
  if (draft.design.stamps) {
    design.stamps = draft.design.stamps.map((stamp) => ({ ...stamp }))
  }
  if (draft.design.photos) {
    design.photos = draft.design.photos.map((photo) => ({ ...photo }))
  }
  return {
    ...draft,
    design,
    ...(draft.photoData ? { photoData: { ...draft.photoData } } : {}),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const stickerSet = new Set<StickerId>(STICKER_IDS)

function normalizeStamps(input: unknown): StampPlacement[] {
  if (!Array.isArray(input)) return []
  const stamps: StampPlacement[] = []
  const seen = new Set<string>()
  let inkCount = 0
  for (const item of input) {
    if (stamps.length >= MAX_STAMPS) break
    const parsed = stampPlacementSchema.safeParse(item)
    if (!parsed.success || seen.has(parsed.data.id)) continue
    if (isInkStamp(parsed.data.stamp)) {
      if (inkCount >= MAX_FREE_STAMPS) continue
      inkCount += 1
    }
    seen.add(parsed.data.id)
    stamps.push(parsed.data)
  }
  return stamps
}

function normalizePhotos(input: unknown): PhotoPlacement[] {
  if (!Array.isArray(input)) return []
  const photos: PhotoPlacement[] = []
  const seen = new Set<string>()
  for (const item of input) {
    if (photos.length >= MAX_PHOTOS) break
    const parsed = photoPlacementSchema.safeParse(item)
    if (!parsed.success || seen.has(parsed.data.id)) continue
    seen.add(parsed.data.id)
    photos.push(parsed.data)
  }
  return photos
}

function normalizePhotoData(
  input: unknown,
  photoIds: ReadonlySet<string>,
): Record<string, string> | undefined {
  if (!isRecord(input)) return undefined
  const clean: Record<string, string> = {}
  let count = 0
  for (const [id, dataUrl] of Object.entries(input)) {
    if (count >= MAX_PHOTOS) break
    if (!photoIds.has(id) || !isPhotoDataUrl(dataUrl)) continue
    clean[id] = dataUrl
    count += 1
  }
  return count > 0 ? clean : undefined
}

function normalizeDesign(input: unknown): GiftDesign {
  if (!isRecord(input)) return { ...DEFAULT_GIFT_DESIGN, stickers: [] }
  const stickers = Array.isArray(input.stickers)
    ? input.stickers
        .filter(
          (sticker): sticker is StickerId =>
            typeof sticker === 'string' && stickerSet.has(sticker as StickerId),
        )
        .slice(0, DRAFT_LIMITS.stickers)
    : []
  const sheet = sheetStyleSchema.safeParse(input.sheet)
  const occasion = occasionSchema.safeParse(input.occasion)
  const stamps = normalizeStamps(input.stamps)
  const photos = normalizePhotos(input.photos)
  return {
    sheet: sheet.success ? sheet.data : DEFAULT_GIFT_DESIGN.sheet,
    stickers,
    ...(occasion.success ? { occasion: occasion.data } : {}),
    ...(stamps.length > 0 ? { stamps } : {}),
    ...(photos.length > 0 ? { photos } : {}),
  }
}

/** Never throws: invalid or missing fields fall back to safe defaults. */
export function normalizeDraft(input: unknown): Draft {
  const record = isRecord(input) ? input : {}
  const now = new Date().toISOString()
  const id = z.uuid().safeParse(record.id)
  const recipientName = nameField.safeParse(record.recipientName)
  const senderName = nameField.safeParse(record.senderName)
  const body = bodyField.safeParse(record.body)
  const createdAt = isoField.safeParse(record.createdAt)
  const updatedAt = isoField.safeParse(record.updatedAt)
  const opensAt = isoField.safeParse(record.opensAt)
  const created = createdAt.success ? createdAt.data : now
  const design = normalizeDesign(record.design)
  const photoIds = new Set((design.photos ?? []).map((photo) => photo.id))
  const photoData = normalizePhotoData(record.photoData, photoIds)

  return {
    id: id.success ? id.data : crypto.randomUUID(),
    recipientName: recipientName.success ? recipientName.data : '',
    senderName: senderName.success ? senderName.data : '',
    body: body.success ? body.data : '',
    design,
    ...(photoData ? { photoData } : {}),
    ...(opensAt.success ? { opensAt: opensAt.data } : {}),
    createdAt: created,
    updatedAt: updatedAt.success ? updatedAt.data : created,
  }
}
