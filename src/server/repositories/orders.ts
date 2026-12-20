import { randomBytes } from 'node:crypto'
import { and, asc, count, eq, gt, gte, inArray } from 'drizzle-orm'
import { orders } from '@/db/schema'
import type { Order } from '@/db/schema'
import type { getDb } from '@/server/db'

export type Db = ReturnType<typeof getDb>

export type OrderStatus = 'pending' | 'paid' | 'consumed' | 'failed'

/** `tk-` + 32 hex chars: unguessable and a valid provider reference. */
export function newOrderReference(): string {
  return `tk-${randomBytes(16).toString('hex')}`
}

export async function insertOrder(
  db: Db,
  values: {
    reference: string
    ownerKeyHash: string
    amountKobo: number
    currency: string
    provider: string
    email: string
  },
): Promise<Order> {
  const [row] = await db
    .insert(orders)
    .values({ ...values, status: 'pending' })
    .returning()
  return row
}

export async function findOrderByReference(
  db: Db,
  reference: string,
): Promise<Order | null> {
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.reference, reference))
    .limit(1)
  return rows.at(0) ?? null
}

/** A webhook can name the checkout instead of our reference. */
export async function findOrderByCheckoutId(
  db: Db,
  checkoutId: string,
): Promise<Order | null> {
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.providerCheckoutId, checkoutId))
    .limit(1)
  return rows.at(0) ?? null
}

/** Remember the checkout id so a webhook can always find its order. */
export async function attachCheckout(
  db: Db,
  reference: string,
  checkoutId: string,
): Promise<void> {
  await db
    .update(orders)
    .set({ providerCheckoutId: checkoutId })
    .where(eq(orders.reference, reference))
}

/** The oldest paid, unconsumed order on this device that covers `minKobo`. */
export async function findUsableOrder(
  db: Db,
  ownerKeyHash: string,
  minKobo: number,
): Promise<Order | null> {
  const rows = await db
    .select()
    .from(orders)
    .where(
      and(
        eq(orders.ownerKeyHash, ownerKeyHash),
        eq(orders.status, 'paid'),
        gte(orders.amountKobo, minKobo),
      ),
    )
    .orderBy(asc(orders.createdAt))
    .limit(1)
  return rows.at(0) ?? null
}

export async function markOrderPaid(
  db: Db,
  reference: string,
  paidAt: Date,
): Promise<boolean> {
  const rows = await db
    .update(orders)
    .set({ status: 'paid', paidAt })
    .where(
      and(
        eq(orders.reference, reference),
        inArray(orders.status, ['pending', 'failed']),
      ),
    )
    .returning({ id: orders.id })
  return rows.length > 0
}

export async function markOrderFailed(
  db: Db,
  reference: string,
): Promise<void> {
  await db
    .update(orders)
    .set({ status: 'failed' })
    .where(and(eq(orders.reference, reference), eq(orders.status, 'pending')))
}

export async function countOrdersCreatedSince(
  db: Db,
  ownerKeyHash: string,
  since: Date,
): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(orders)
    .where(
      and(eq(orders.ownerKeyHash, ownerKeyHash), gt(orders.createdAt, since)),
    )
  return Number(rows.at(0)?.value ?? 0)
}
