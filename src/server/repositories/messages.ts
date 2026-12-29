import { and, count, desc, eq, gt, inArray, isNull, or, sql } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { messageEvents, messages } from '@/db/schema'
import type { Message } from '@/db/schema'
import type { GiftDesign, PhotoUpload } from '@/lib/contracts'
import type { getDb } from '@/server/db'

export type Db = ReturnType<typeof getDb>

export type InsertMessageValues = {
  token: string
  recipientName: string
  senderName: string
  body: string
  design: GiftDesign
  photos?: PhotoUpload[]
  ownerKeyHash: string
  opensAt?: Date | null
}

/** Shelf rows never carry photo bytes, so the list stays light. */
export type ShelfMessageRow = Pick<
  Message,
  | 'id'
  | 'token'
  | 'recipientName'
  | 'senderName'
  | 'body'
  | 'design'
  | 'createdAt'
  | 'expiresAt'
  | 'opensAt'
  | 'firstOpenedAt'
  | 'openCount'
>

function publiclyVisible(now: Date) {
  return and(
    isNull(messages.deletedAt),
    or(isNull(messages.expiresAt), gt(messages.expiresAt, now)),
  )
}

export async function insertMessage(
  db: Db,
  values: InsertMessageValues,
): Promise<Message> {
  const id = randomUUID()
  const [inserted] = await db.batch([
    db
      .insert(messages)
      .values({
        id,
        ...values,
        photos: values.photos ?? [],
        opensAt: values.opensAt ?? null,
      })
      .returning(),
    db.insert(messageEvents).values({ messageId: id, type: 'created' }),
  ])
  const row = inserted.at(0)
  if (!row) throw new Error('Message insert returned no row')
  return row
}

export async function findPublicMessageByToken(
  db: Db,
  token: string,
  now = new Date(),
): Promise<Message | null> {
  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.token, token), publiclyVisible(now)))
    .limit(1)
  return rows.at(0) ?? null
}

export async function countMessagesCreatedSince(
  db: Db,
  ownerKeyHash: string,
  since: Date,
): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(messages)
    .where(
      and(
        eq(messages.ownerKeyHash, ownerKeyHash),
        gt(messages.createdAt, since),
      ),
    )
  const row = rows.at(0)
  return Number(row?.value ?? 0)
}

export async function markMessageOpened(
  db: Db,
  token: string,
  meta: { ua?: string } = {},
): Promise<{ firstOpenedAt: Date; openCount: number } | null> {
  const now = new Date()
  const rows = await db
    .update(messages)
    .set({
      firstOpenedAt: sql`coalesce(${messages.firstOpenedAt}, now())`,
      openCount: sql`${messages.openCount} + 1`,
    })
    .where(and(eq(messages.token, token), publiclyVisible(now)))
    .returning({
      id: messages.id,
      firstOpenedAt: messages.firstOpenedAt,
      openCount: messages.openCount,
    })
  const row = rows.at(0)
  if (!row) return null
  await db.insert(messageEvents).values({
    messageId: row.id,
    type: 'opened',
    meta: meta.ua ? { ua: meta.ua } : {},
  })
  return {
    firstOpenedAt: row.firstOpenedAt ?? now,
    openCount: row.openCount,
  }
}

/** Shelf rows for every owner hash this request may see (device + account). */
export async function listMessagesByOwnerHashes(
  db: Db,
  ownerKeyHashes: string[],
): Promise<ShelfMessageRow[]> {
  return db
    .select({
      id: messages.id,
      token: messages.token,
      recipientName: messages.recipientName,
      senderName: messages.senderName,
      body: messages.body,
      design: messages.design,
      createdAt: messages.createdAt,
      expiresAt: messages.expiresAt,
      opensAt: messages.opensAt,
      firstOpenedAt: messages.firstOpenedAt,
      openCount: messages.openCount,
    })
    .from(messages)
    .where(
      and(
        inArray(messages.ownerKeyHash, ownerKeyHashes),
        isNull(messages.deletedAt),
      ),
    )
    .orderBy(desc(messages.createdAt), desc(messages.id))
}

export async function softDeleteMessage(
  db: Db,
  id: string,
  ownerKeyHashes: string[],
): Promise<boolean> {
  const rows = await db
    .update(messages)
    .set({ deletedAt: sql`now()` })
    .where(
      and(
        eq(messages.id, id),
        inArray(messages.ownerKeyHash, ownerKeyHashes),
        isNull(messages.deletedAt),
      ),
    )
    .returning({ id: messages.id })
  const row = rows.at(0)
  if (!row) return false
  await db.insert(messageEvents).values({ messageId: row.id, type: 'deleted' })
  return true
}
