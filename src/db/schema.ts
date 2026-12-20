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

/**
 * An email identity. Created lazily on the first magic link request; the
 * email is the account's only credential until a link is verified.
 */
export const accounts = pgTable('accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
    .notNull()
    .defaultNow(),
})

/** One signed-in browser. Only the hash of the cookie token is stored. */
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    lastSeenAt: timestamp('last_seen_at', {
      withTimezone: true,
      mode: 'date',
    })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' })
      .notNull(),
  },
  (table) => [index('sessions_account_id_idx').on(table.accountId)],
)

/**
 * One emailed sign-in link. Single use and short lived, stored hashed. The
 * requesting tab polls with `pendingHash`; `ownerKeyHash` is the device whose
 * notes are adopted into the account when the link is verified.
 */
export const magicLinks = pgTable(
  'magic_links',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    pendingHash: text('pending_hash').notNull(),
    ownerKeyHash: text('owner_key_hash'),
    requestIpHash: text('request_ip_hash'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' })
      .notNull(),
    usedAt: timestamp('used_at', { withTimezone: true, mode: 'date' }),
    confirmedAt: timestamp('confirmed_at', {
      withTimezone: true,
      mode: 'date',
    }),
    claimedAt: timestamp('claimed_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [
    index('magic_links_pending_hash_idx').on(table.pendingHash),
    index('magic_links_account_created_idx').on(
      table.accountId,
      table.createdAt,
    ),
  ],
)

/**
 * A device owner key that belongs to an account. One device key belongs to at
 * most one account; signing in with a different account moves it.
 */
export const accountDevices = pgTable(
  'account_devices',
  {
    ownerKeyHash: text('owner_key_hash').primaryKey(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('account_devices_account_id_idx').on(table.accountId)],
)

export type Message = typeof messages.$inferSelect
export type NewMessage = typeof messages.$inferInsert
export type MessageEvent = typeof messageEvents.$inferSelect
export type NewMessageEvent = typeof messageEvents.$inferInsert
export type Order = typeof orders.$inferSelect
export type NewOrder = typeof orders.$inferInsert
export type Account = typeof accounts.$inferSelect
export type Session = typeof sessions.$inferSelect
export type MagicLink = typeof magicLinks.$inferSelect
export type AccountDevice = typeof accountDevices.$inferSelect
