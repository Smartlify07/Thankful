import { z } from 'zod'
import { GIFT_TOKEN_LENGTH, isGiftTokenFormat } from './gift-token'
import { ORDER_REFERENCE_PATTERN, occasionSchema } from './occasions'
import { OWNER_KEY_LENGTH, isOwnerKeyFormat } from './owner-key'
import { MAX_PHOTO_DATA_URL, MAX_PHOTOS, isPhotoDataUrl } from './photos'
import { MAX_FREE_STAMPS, MAX_STAMPS, STAMP_IDS, isInkStamp } from './stamps'

export const SHEET_STYLES = ['classic', 'ruled', 'taped'] as const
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

export const MAX_RECIPIENT_NAME = 60
export const MAX_SENDER_NAME = 60
export const MAX_BODY = 2000
export const MAX_STICKERS = 24
export const MAX_USER_AGENT = 200
export const MAX_CHECKOUT_EMAIL = 254
export const MAX_PHOTOS_PER_NOTE = MAX_PHOTOS
export const MAX_STAMPS_PER_NOTE = MAX_STAMPS

export const sheetStyleSchema = z.enum(SHEET_STYLES)
export const stickerIdSchema = z.enum(STICKER_IDS)
export const stampIdSchema = z.enum(STAMP_IDS)

/** Where one stamp sits on the sheet. x/y are 0–1 fractions of the paper. */
export const stampPlacementSchema = z.object({
  id: z.uuid(),
  stamp: stampIdSchema,
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  r: z.number().min(-45).max(45),
})

/** Where one photo sits, how big and at what tilt. w is a fraction of paper width. */
export const photoPlacementSchema = z.object({
  id: z.uuid(),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  w: z.number().min(0.12).max(0.85),
  r: z.number().min(-180).max(180),
  aspect: z.number().min(0.2).max(5),
})

/** The processed picture bytes that travel with a sealed note. */
export const photoUploadSchema = z.object({
  id: z.uuid(),
  dataUrl: z
    .string()
    .max(MAX_PHOTO_DATA_URL)
    .refine(isPhotoDataUrl, 'Photos must be JPEG, PNG or WebP images.'),
})

/** `occasion` is absent on classic notes; its presence makes a note premium. */
export const giftDesignSchema = z
  .object({
    sheet: sheetStyleSchema.default('classic'),
    stickers: z.array(stickerIdSchema).max(MAX_STICKERS).prefault([]),
    occasion: occasionSchema.optional(),
    stamps: z.array(stampPlacementSchema).max(MAX_STAMPS).optional(),
    photos: z.array(photoPlacementSchema).max(MAX_PHOTOS).optional(),
  })
  .superRefine((design, ctx) => {
    const stamps = design.stamps ?? []
    const inkCount = stamps.filter((item) => isInkStamp(item.stamp)).length
    if (inkCount > MAX_FREE_STAMPS) {
      ctx.addIssue({
        code: 'custom',
        path: ['stamps'],
        message: `Use up to ${MAX_FREE_STAMPS} free stamps on one note.`,
      })
    }
    if (new Set(stamps.map((item) => item.id)).size !== stamps.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['stamps'],
        message: 'Each stamp needs its own id.',
      })
    }
    const photos = design.photos ?? []
    if (new Set(photos.map((item) => item.id)).size !== photos.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['photos'],
        message: 'Each photo needs its own id.',
      })
    }
  })

export const DEFAULT_GIFT_DESIGN: GiftDesign = {
  sheet: 'classic',
  stickers: [],
}

export const ownerKeySchema = z.string().refine(isOwnerKeyFormat, {
  message: `Expected a ${OWNER_KEY_LENGTH}-character device key.`,
})

export const giftTokenSchema = z.string().refine(isGiftTokenFormat, {
  message: `Expected a ${GIFT_TOKEN_LENGTH}-character gift token.`,
})

const recipientNameSchema = z
  .string()
  .trim()
  .min(1, 'Add who this note is for.')
  .max(
    MAX_RECIPIENT_NAME,
    `Keep the name under ${MAX_RECIPIENT_NAME} characters.`,
  )

const senderNameSchema = z
  .string()
  .trim()
  .max(MAX_SENDER_NAME, `Keep the name under ${MAX_SENDER_NAME} characters.`)

const bodySchema = z
  .string()
  .trim()
  .min(1, 'Write a little something first.')
  .max(MAX_BODY, `Keep the note under ${MAX_BODY} characters.`)

export const createMessageInputSchema = z
  .object({
    ownerKey: ownerKeySchema,
    recipientName: recipientNameSchema,
    senderName: senderNameSchema.default(''),
    body: bodySchema,
    design: giftDesignSchema.prefault({}),
    /** Processed photo bytes, matched one-to-one with `design.photos`. */
    photos: z.array(photoUploadSchema).max(MAX_PHOTOS).prefault([]),
    /** When set, the box stays shut until this time. Premium. */
    opensAt: z.iso.datetime().optional(),
    /** The paid, unused order that pays for a premium note. */
    orderReference: z.string().regex(ORDER_REFERENCE_PATTERN).optional(),
  })
  .superRefine((data, ctx) => {
    const layoutIds = (data.design.photos ?? []).map((photo) => photo.id).sort()
    const uploadIds = data.photos.map((photo) => photo.id).sort()
    if (
      layoutIds.length !== uploadIds.length ||
      layoutIds.some((id, index) => id !== uploadIds[index])
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['photos'],
        message: 'Photos and their placement do not match.',
      })
    }
  })

/**
 * Public gift payload. Deliberately excludes id, owner_key_hash, open_count,
 * expires_at and deleted_at: the recipient only needs what renders the gift.
 */
export const giftViewSchema = z.object({
  token: giftTokenSchema,
  recipientName: z.string().min(1).max(MAX_RECIPIENT_NAME),
  senderName: z.string().max(MAX_SENDER_NAME),
  body: z.string().min(1).max(MAX_BODY),
  design: giftDesignSchema,
  photoData: z.array(photoUploadSchema).max(MAX_PHOTOS).default([]),
  createdAt: z.iso.datetime(),
  opensAt: z.iso.datetime().nullable(),
  firstOpenedAt: z.iso.datetime().nullable(),
})

export const shelfMessageSchema = z.object({
  id: z.uuid(),
  token: giftTokenSchema,
  recipientName: z.string().min(1).max(MAX_RECIPIENT_NAME),
  senderName: z.string().max(MAX_SENDER_NAME),
  body: z.string().min(1).max(MAX_BODY),
  design: giftDesignSchema,
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime().nullable(),
  opensAt: z.iso.datetime().nullable(),
  firstOpenedAt: z.iso.datetime().nullable(),
  openCount: z.int().min(0),
})

export const giftTokenInputSchema = z.object({ token: giftTokenSchema })

export const markGiftOpenedInputSchema = z.object({
  token: giftTokenSchema,
  meta: z
    .object({
      ua: z
        .string()
        .trim()
        .transform((value) => value.slice(0, MAX_USER_AGENT))
        .optional(),
    })
    .optional(),
})

export const listMyMessagesInputSchema = z.object({ ownerKey: ownerKeySchema })

export const deleteMyMessageInputSchema = z.object({
  ownerKey: ownerKeySchema,
  id: z.uuid(),
})

/**
 * Asks for a sign-in link. `pendingSecret` is the requesting tab's polling
 * secret and `ownerKey` is the device whose notes should follow the account.
 */
export const magicLinkRequestInputSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email().max(MAX_CHECKOUT_EMAIL)),
  pendingSecret: ownerKeySchema,
  ownerKey: ownerKeySchema,
})

/** Consumes the emailed link. `ownerKey` is the device opening it, if any. */
export const magicLinkVerifyInputSchema = z.object({
  token: z.string().min(20).max(200),
  ownerKey: ownerKeySchema.optional(),
})

/** The requesting tab checks whether its link was opened elsewhere. */
export const magicLinkPollInputSchema = z.object({
  pendingSecret: ownerKeySchema,
  ownerKey: ownerKeySchema.optional(),
})

/** Starts a payment for whatever paid extras the note carries. */
export const startCheckoutInputSchema = z.object({
  ownerKey: ownerKeySchema,
  email: z.email().max(MAX_CHECKOUT_EMAIL),
  design: giftDesignSchema.prefault({}),
  opensAt: z.iso.datetime().optional(),
})

/** Asks what happened to a payment that was started earlier. */
export const confirmOrderInputSchema = z.object({
  reference: z.string().regex(ORDER_REFERENCE_PATTERN),
})

export type SheetStyle = (typeof SHEET_STYLES)[number]
export type StickerId = (typeof STICKER_IDS)[number]
export type StampPlacement = z.infer<typeof stampPlacementSchema>
export type PhotoPlacement = z.infer<typeof photoPlacementSchema>
export type PhotoUpload = z.infer<typeof photoUploadSchema>
export type GiftDesign = z.infer<typeof giftDesignSchema>
export type GiftDesignInput = z.input<typeof giftDesignSchema>
/** Caller-facing input (optional fields may be omitted). */
export type CreateMessageInput = z.input<typeof createMessageInputSchema>
/** Parsed output handed to the server handler. */
export type CreateMessageData = z.output<typeof createMessageInputSchema>
export type MarkGiftOpenedInput = z.input<typeof markGiftOpenedInputSchema>
export type GiftView = z.infer<typeof giftViewSchema>
export type ShelfMessage = z.infer<typeof shelfMessageSchema>
/** What the client knows about the signed-in account, if any. */
export type SessionView = { email: string }

const FIELD_LABELS: Record<string, string> = {
  ownerKey: 'Device key',
  recipientName: 'Recipient',
  senderName: 'From',
  body: 'Note',
  design: 'Design',
  occasion: 'Box',
  photos: 'Photos',
  stamps: 'Stamps',
  opensAt: 'Opening time',
  orderReference: 'Payment',
  email: 'Email',
  reference: 'Payment',
  token: 'Link',
  id: 'Note',
  meta: 'Open details',
  pendingSecret: 'Sign-in request',
}

/** Turn the first zod issue into copy that names the field and next action. */
export function zodErrorMessage(error: z.ZodError): string {
  const issue = error.issues.at(0)
  if (!issue) return 'Something in that note could not be checked. Try again.'
  const key = typeof issue.path[0] === 'string' ? issue.path[0] : ''
  const label = FIELD_LABELS[key]
  return label ? `${label}: ${issue.message}` : issue.message
}
