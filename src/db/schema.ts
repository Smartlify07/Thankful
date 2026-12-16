import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    token: text('token').notNull().unique(),
    recipientName: text('recipient_name').notNull(),
    senderName: text('sender_name').notNull(),
    body: text('body').notNull(),
    design: jsonb('design')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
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
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [index('messages_owner_key_hash_idx').on(table.ownerKeyHash)],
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
