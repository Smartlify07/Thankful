import { z } from 'zod'
import { GIFT_TOKEN_LENGTH, isGiftTokenFormat } from './gift-token'
import { ORDER_REFERENCE_PATTERN, occasionSchema } from './occasions'
import { OWNER_KEY_LENGTH, isOwnerKeyFormat } from './owner-key'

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

export const sheetStyleSchema = z.enum(SHEET_STYLES)
export const stickerIdSchema = z.enum(STICKER_IDS)

/** `occasion` is absent on classic notes; its presence makes a note premium. */
export const giftDesignSchema = z.object({
  sheet: sheetStyleSchema.default('classic'),
  stickers: z.array(stickerIdSchema).max(MAX_STICKERS).prefault([]),
  occasion: occasionSchema.optional(),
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

export const createMessageInputSchema = z.object({
  ownerKey: ownerKeySchema,
  recipientName: recipientNameSchema,
  senderName: senderNameSchema.default(''),
  body: bodySchema,
  design: giftDesignSchema.prefault({}),
  /** When set, the box stays shut until this time. Premium. */
  opensAt: z.iso.datetime().optional(),
  /** The paid, unused order that pays for a premium note. */
  orderReference: z.string().regex(ORDER_REFERENCE_PATTERN).optional(),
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

/** Starts a ₦500 payment. Paystack needs an email to create one. */
export const startCheckoutInputSchema = z.object({
  ownerKey: ownerKeySchema,
  email: z.email().max(MAX_CHECKOUT_EMAIL),
})

/** Asks what happened to a payment that was started earlier. */
export const confirmOrderInputSchema = z.object({
  reference: z.string().regex(ORDER_REFERENCE_PATTERN),
})

export type SheetStyle = (typeof SHEET_STYLES)[number]
export type StickerId = (typeof STICKER_IDS)[number]
export type GiftDesign = z.infer<typeof giftDesignSchema>
export type GiftDesignInput = z.input<typeof giftDesignSchema>
/** Caller-facing input (optional fields may be omitted). */
export type CreateMessageInput = z.input<typeof createMessageInputSchema>
/** Parsed output handed to the server handler. */
export type CreateMessageData = z.output<typeof createMessageInputSchema>
export type MarkGiftOpenedInput = z.input<typeof markGiftOpenedInputSchema>
export type GiftView = z.infer<typeof giftViewSchema>
export type ShelfMessage = z.infer<typeof shelfMessageSchema>

const FIELD_LABELS: Record<string, string> = {
  ownerKey: 'Device key',
  recipientName: 'Recipient',
  senderName: 'From',
  body: 'Note',
  design: 'Design',
  occasion: 'Box',
  opensAt: 'Opening time',
  orderReference: 'Payment',
  email: 'Email',
  reference: 'Payment',
  token: 'Gift link',
  id: 'Note',
  meta: 'Open details',
}

/** Turn the first zod issue into copy that names the field and next action. */
export function zodErrorMessage(error: z.ZodError): string {
  const issue = error.issues.at(0)
  if (!issue) return 'Something in that note could not be checked. Try again.'
  const key = typeof issue.path[0] === 'string' ? issue.path[0] : ''
  const label = FIELD_LABELS[key]
  return label ? `${label}: ${issue.message}` : issue.message
}
