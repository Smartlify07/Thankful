import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import type { GiftDesign, PhotoUpload } from '../lib/contracts'

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    token: text('token').notNull().unique(),
    recipientName: text('recipient_name').notNull(),
    senderName: text('sender_name').notNull(),
    body: text('body').notNull(),
    design: jsonb('design').$type<GiftDesign>().notNull().default({
      sheet: 'classic',
      stickers: [],
    }),
    /** Processed photo bytes, matched to `design.photos` ids. */
    photos: jsonb('photos').$type<PhotoUpload[]>().notNull().default([]),
    ownerKeyHash: text('owner_key_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }),
    firstOpenedAt: timestamp('first_opened_at', {
      withTimezone: true,
      mode: 'date',
    }),
    openCount: integer('open_count').notNull().default(0),
    /** When set, the box stays shut until this time (a premium time lock). */
    opensAt: timestamp('opens_at', { withTimezone: true, mode: 'date' }),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [
    index('messages_owner_key_hash_idx').on(table.ownerKeyHash),
    index('messages_owner_key_hash_created_at_idx').on(
      table.ownerKeyHash,
      table.createdAt,
    ),
  ],
)

/**
 * One ₦500 payment for one premium seal. `pending` until Paystack confirms
 * it, then `paid` until the note that used it is sealed (`consumed`).
 */
export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reference: text('reference').notNull().unique(),
    ownerKeyHash: text('owner_key_hash').notNull(),
    status: text('status').notNull(),
    amountKobo: integer('amount_kobo').notNull(),
    currency: text('currency').notNull(),
    provider: text('provider').notNull(),
    email: text('email').notNull(),
    messageId: uuid('message_id').references(() => messages.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    paidAt: timestamp('paid_at', { withTimezone: true, mode: 'date' }),
    consumedAt: timestamp('consumed_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [index('orders_owner_key_hash_idx').on(table.ownerKeyHash)],
)

export const messageEvents = pgTable(
  'message_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => messages.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    meta: jsonb('meta').$type<Record<string, unknown>>().default({}),
  },
  (table) => [index('message_events_message_id_idx').on(table.messageId)],
)

export type Message = typeof messages.$inferSelect
export type NewMessage = typeof messages.$inferInsert
export type MessageEvent = typeof messageEvents.$inferSelect
export type NewMessageEvent = typeof messageEvents.$inferInsert
export type Order = typeof orders.$inferSelect
export type NewOrder = typeof orders.$inferInsert
