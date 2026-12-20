import { and, eq, isNull, sql } from 'drizzle-orm'
import { paymentEvents } from '@/db/schema'
import type { Db } from './orders'

export type BeginEventResult = 'new' | 'retry' | 'done'

/**
 * Durably record a webhook event before acting on it. A redelivery of an
 * unfinished event is allowed to run again ('retry'); a finished one is not
 * ('done'), which is what makes duplicate deliveries harmless.
 */
export async function beginPaymentEvent(
  db: Db,
  event: { eventId: string; type: string; payload: Record<string, unknown> },
): Promise<BeginEventResult> {
  const inserted = await db
    .insert(paymentEvents)
    .values({
      provider: 'bachs',
      eventId: event.eventId,
      type: event.type,
      payload: event.payload,
    })
    .onConflictDoNothing({
      target: [paymentEvents.provider, paymentEvents.eventId],
    })
    .returning({ id: paymentEvents.id })
  if (inserted.length > 0) return 'new'

  const rows = await db
    .select({ processedAt: paymentEvents.processedAt })
    .from(paymentEvents)
    .where(
      and(
        eq(paymentEvents.provider, 'bachs'),
        eq(paymentEvents.eventId, event.eventId),
      ),
    )
    .limit(1)
  return rows.at(0)?.processedAt ? 'done' : 'retry'
}

/** Finish an event that needed no order change (ignored, mismatch, unknown). */
export async function finishPaymentEvent(
  db: Db,
  eventId: string,
  note: string,
): Promise<void> {
  await db
    .update(paymentEvents)
    .set({ processedAt: new Date(), note })
    .where(
      and(
        eq(paymentEvents.provider, 'bachs'),
        eq(paymentEvents.eventId, eventId),
        isNull(paymentEvents.processedAt),
      ),
    )
}

/**
 * Mark the order paid and the event finished in one statement. Postgres runs
 * both data-modifying CTEs atomically, so a crash can never leave a paid
 * order with an unprocessed event (or the reverse). The order update only
 * moves pending/failed → paid, so a late older event cannot downgrade it.
 */
export async function fulfilOrderFromEvent(
  db: Db,
  input: {
    eventId: string
    reference: string
    paidAt: Date
    note: string
  },
): Promise<void> {
  await db.execute(sql`
    WITH paid AS (
      UPDATE "orders"
      SET "status" = 'paid', "paid_at" = ${input.paidAt.toISOString()}::timestamptz
      WHERE "reference" = ${input.reference}
        AND "status" IN ('pending', 'failed')
      RETURNING "id"
    ), finished AS (
      UPDATE "payment_events"
      SET "processed_at" = now(), "note" = ${input.note}
      WHERE "provider" = 'bachs'
        AND "event_id" = ${input.eventId}
        AND "processed_at" IS NULL
      RETURNING "id"
    )
    SELECT 1
  `)
}
