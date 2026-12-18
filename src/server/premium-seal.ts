import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { messageEvents, messages } from '@/db/schema'
import { lockTimeProblem } from '@/lib/lock-time'
import { quoteNote } from '@/lib/occasions'
import { orderRejection, PremiumRequiredError } from '@/server/premium'
import { findOrderByReference } from '@/server/repositories/orders'
import type { Db } from '@/server/repositories/orders'
import type { InsertMessageValues } from '@/server/repositories/messages'

export type PremiumSealInput = InsertMessageValues & {
  opensAt: Date | null
  orderReference: string
}

/**
 * Consumes a paid, unused order that covers this note's extras and inserts the
 * note in one SQL statement. The INSERT only happens when the UPDATE inside
 * the CTE matched a row that is still `paid` for this device, so one payment
 * can never seal two notes and a paid note can never exist without an order.
 */
export async function sealPremiumNote(
  db: Db,
  input: PremiumSealInput,
  ownerKeyHash: string,
): Promise<{ id: string; token: string }> {
  if (input.opensAt) {
    const problem = lockTimeProblem(input.opensAt.toISOString())
    if (problem) throw new PremiumRequiredError(problem)
  }

  const requiredKobo = quoteNote({
    design: input.design,
    opensAt: input.opensAt ? input.opensAt.toISOString() : null,
  }).totalKobo
  if (requiredKobo <= 0) {
    throw new PremiumRequiredError('This note has nothing to pay for.')
  }

  const order = await findOrderByReference(db, input.orderReference)
  if (!order) {
    throw new PremiumRequiredError(
      'That payment could not be found. Seal again to pay for this note.',
    )
  }
  const rejection = orderRejection(order, ownerKeyHash, requiredKobo)
  if (rejection) throw new PremiumRequiredError(rejection)

  const id = randomUUID()
  const opensAtSql = input.opensAt
    ? sql`${input.opensAt.toISOString()}::timestamptz`
    : sql`null`

  await db.execute(sql`
    WITH consumed AS (
      UPDATE "orders"
      SET "status" = 'consumed', "message_id" = ${id}::uuid, "consumed_at" = now()
      WHERE "reference" = ${input.orderReference}
        AND "status" = 'paid'
        AND "owner_key_hash" = ${ownerKeyHash}
        AND "amount_kobo" >= ${requiredKobo}
      RETURNING "id"
    )
    INSERT INTO "messages" (
      "id", "token", "recipient_name", "sender_name", "body",
      "design", "photos", "owner_key_hash", "opens_at", "created_at"
    )
    SELECT
      ${id}::uuid, ${input.token}, ${input.recipientName}, ${input.senderName},
      ${input.body}, ${JSON.stringify(input.design)}::jsonb,
      ${JSON.stringify(input.photos ?? [])}::jsonb, ${ownerKeyHash},
      ${opensAtSql}, now()
    WHERE EXISTS (SELECT 1 FROM consumed)
  `)

  const rows = await db
    .select({ id: messages.id, token: messages.token })
    .from(messages)
    .where(eq(messages.id, id))
    .limit(1)
  const row = rows.at(0)
  if (!row) {
    throw new PremiumRequiredError(
      'That payment has already been used on another note.',
    )
  }

  // The note exists and the order is consumed; a failed audit row must not
  // make the client retry a seal that already happened.
  await db
    .insert(messageEvents)
    .values({ messageId: row.id, type: 'created' })
    .catch(() => undefined)

  return row
}
