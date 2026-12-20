import type { CheckoutState } from './provider'

/** The envelope fields Thankful acts on. Bachs adds fields over time. */
export type BachsEvent = {
  id: string
  type: string
  createdAt: string
  checkoutId: string | null
  reference: string | null
}

/** Event types that can mean a checkout was paid. */
export const FULFILLING_EVENT_TYPES = [
  'checkout.completed',
  'collection.succeeded',
] as const

function text(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

/** Leniently read an event envelope; unknown or new fields are ignored. */
export function readBachsEvent(payload: unknown): BachsEvent | null {
  if (!payload || typeof payload !== 'object') return null
  const envelope = payload as Record<string, unknown>
  const data =
    envelope.data && typeof envelope.data === 'object'
      ? (envelope.data as Record<string, unknown>)
      : {}
  const id = text(envelope.id)
  const type = text(envelope.type)
  if (!id || !type) return null
  return {
    id,
    type,
    createdAt: text(envelope.created_at) ?? new Date(0).toISOString(),
    checkoutId: text(data.checkout_id),
    reference: text(data.reference),
  }
}

export type MatchingOrder = {
  reference: string
  amountKobo: number
  currency: string
  status: string
}

export type EventDeps = {
  /** Record the event id; 'done' means an earlier delivery finished it. */
  beginEvent: (event: BachsEvent) => Promise<'new' | 'retry' | 'done'>
  findOrder: (event: BachsEvent) => Promise<MatchingOrder | null>
  getCheckout: (checkoutId: string) => Promise<CheckoutState>
  /** Mark the order paid and the event finished in one database statement. */
  fulfil: (event: BachsEvent, order: MatchingOrder) => Promise<void>
  finish: (event: BachsEvent, note: string) => Promise<void>
}

export type EventOutcome =
  | 'ignored'
  | 'duplicate'
  | 'unknown-order'
  | 'pending'
  | 'paid'
  | 'mismatch'

/**
 * One verified Bachs event, applied once. The order is only marked paid after
 * the checkout itself reports completed with at least the expected amount and
 * the same currency. A pending checkout returns 'pending' (the route answers
 * 503) so Bachs delivers the event again; an older event can never downgrade
 * an order because fulfilment only moves pending/failed → paid.
 */
export async function processBachsEvent(
  event: BachsEvent,
  deps: EventDeps,
): Promise<EventOutcome> {
  if (!(FULFILLING_EVENT_TYPES as readonly string[]).includes(event.type)) {
    return 'ignored'
  }
  const begun = await deps.beginEvent(event)
  if (begun === 'done') return 'duplicate'

  const order = await deps.findOrder(event)
  if (!order) {
    await deps.finish(event, 'No matching order')
    return 'unknown-order'
  }
  if (order.status === 'paid' || order.status === 'consumed') {
    await deps.finish(event, 'Order was already paid')
    return 'paid'
  }
  if (!event.checkoutId) {
    await deps.finish(event, 'Event carries no checkout')
    return 'ignored'
  }

  const checkout = await deps.getCheckout(event.checkoutId)
  if (checkout.status !== 'completed') return 'pending'
  if (
    checkout.amountKobo < order.amountKobo ||
    checkout.currency !== order.currency
  ) {
    await deps.finish(event, 'Amount or currency did not match the order')
    return 'mismatch'
  }

  await deps.fulfil(event, order)
  return 'paid'
}
