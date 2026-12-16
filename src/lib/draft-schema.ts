import { z } from 'zod'
import {
  DEFAULT_GIFT_DESIGN,
  MAX_BODY,
  MAX_RECIPIENT_NAME,
  MAX_SENDER_NAME,
  STICKER_IDS,
  giftDesignSchema,
  sheetStyleSchema,
} from './contracts'
import type { GiftDesign, StickerId } from './contracts'

export const DRAFT_LIMITS = {
  name: MAX_RECIPIENT_NAME,
  body: MAX_BODY,
  stickers: 24,
  stickerId: 32,
} as const

export const SHEET_KINDS = ['classic', 'ruled', 'taped'] as const
export type SheetKind = (typeof SHEET_KINDS)[number]

export const sheetSchema = sheetStyleSchema
export { giftDesignSchema }
export type { GiftDesign }

const nameField = z.string().max(MAX_SENDER_NAME)
const bodyField = z.string().max(MAX_BODY)
const isoField = z.iso.datetime()

export const draftSchema = z.object({
  id: z.uuid(),
  recipientName: nameField.default(''),
  senderName: nameField.default(''),
  body: bodyField.default(''),
  design: giftDesignSchema.default(() => ({ ...DEFAULT_GIFT_DESIGN })),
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const stickerSet = new Set<StickerId>(STICKER_IDS)

function normalizeDesign(input: unknown): GiftDesign {
  if (!isRecord(input)) return { ...DEFAULT_GIFT_DESIGN, stickers: [] }
  const stickers = Array.isArray(input.stickers)
    ? input.stickers
        .filter(
          (sticker): sticker is StickerId =>
            typeof sticker === 'string' &&
            stickerSet.has(sticker as StickerId),
        )
        .slice(0, DRAFT_LIMITS.stickers)
    : []
  const sheet = sheetStyleSchema.safeParse(input.sheet)
  return {
    sheet: sheet.success ? sheet.data : DEFAULT_GIFT_DESIGN.sheet,
    stickers,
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
  const created = createdAt.success ? createdAt.data : now

  return {
    id: id.success ? id.data : crypto.randomUUID(),
    recipientName: recipientName.success ? recipientName.data : '',
    senderName: senderName.success ? senderName.data : '',
    body: body.success ? body.data : '',
    design: normalizeDesign(record.design),
    createdAt: created,
    updatedAt: updatedAt.success ? updatedAt.data : created,
  }
}
