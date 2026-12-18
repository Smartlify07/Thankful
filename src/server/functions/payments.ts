import { createServerFn } from '@tanstack/react-start'
import {
  confirmOrderInputSchema,
  startCheckoutInputSchema,
} from '@/lib/contracts'
import { lockTimeProblem } from '@/lib/lock-time'
import { PREMIUM_CURRENCY, quoteNote } from '@/lib/occasions'
import { hashOwnerKey } from '@/lib/owner-key'
import { getDb } from '@/server/db'
import { paystackFromEnv } from '@/server/paystack'
import {
  isRateLimited,
  RateLimitError,
  rateLimitWindowStart,
} from '@/server/rate-limit'
import {
  countOrdersCreatedSince,
  findOrderByReference,
  findUsableOrder,
  insertOrder,
  markOrderFailed,
  markOrderPaid,
  newOrderReference,
} from '@/server/repositories/orders'
import { requestOrigin } from '@/server/request-origin'

/** Payment attempts allowed per device per hour. */
export const CHECKOUT_RATE_LIMIT_MAX = 12

export type OrderConfirmation =
  'paid' | 'consumed' | 'pending' | 'failed' | 'missing'

/**
 * Starts a payment that covers this note's paid extras (occasion box/time
 * lock, paid stamps, photos). Returns an authorization URL to redirect to, or
 * null when this device already holds a paid, unused order big enough.
 */
export const startPremiumCheckout = createServerFn({ method: 'POST' })
  .validator(startCheckoutInputSchema)
  .handler(
    async ({
      data,
    }): Promise<{ reference: string; authorizationUrl: string | null }> => {
      const lockProblem = lockTimeProblem(data.opensAt ?? null)
      if (lockProblem) throw new Error(lockProblem)
      const quote = quoteNote({
        design: data.design,
        opensAt: data.opensAt ?? null,
      })
      if (quote.totalKobo <= 0) {
        throw new Error('There is nothing to pay for on this note.')
      }
      const db = getDb()
      const ownerKeyHash = await hashOwnerKey(data.ownerKey)
      const existing = await findUsableOrder(db, ownerKeyHash, quote.totalKobo)
      if (existing)
        return { reference: existing.reference, authorizationUrl: null }

      const recent = await countOrdersCreatedSince(
        db,
        ownerKeyHash,
        rateLimitWindowStart(),
      )
      if (isRateLimited(recent)) {
        throw new RateLimitError(
          'Too many payment attempts from this device this hour. Try again soon.',
        )
      }

      const { client } = paystackFromEnv()
      const origin = requestOrigin()
      const reference = newOrderReference()
      const session = await client.initialize({
        email: data.email,
        amountKobo: quote.totalKobo,
        reference,
        callbackUrl: `${origin}/`,
        cancelUrl: `${origin}/`,
      })
      await insertOrder(db, {
        reference,
        ownerKeyHash,
        amountKobo: quote.totalKobo,
        currency: PREMIUM_CURRENCY,
        provider: 'paystack',
        email: data.email,
      })
      return { reference, authorizationUrl: session.authorizationUrl }
    },
  )

/** Asks Paystack what happened to a payment and records the answer. */
export const confirmOrder = createServerFn({ method: 'POST' })
  .validator(confirmOrderInputSchema)
  .handler(async ({ data }): Promise<{ status: OrderConfirmation }> => {
    const db = getDb()
    const order = await findOrderByReference(db, data.reference)
    if (!order) return { status: 'missing' }
    if (order.status === 'consumed' || order.status === 'paid') {
      return { status: order.status }
    }

    const { client, mode } = paystackFromEnv()
    const result = await client.verify(order.reference)
    const genuine =
      result.status === 'success' &&
      result.reference === order.reference &&
      result.amountKobo >= order.amountKobo &&
      result.currency === order.currency &&
      !(mode === 'live' && result.domain === 'test')
    if (genuine) {
      await markOrderPaid(
        db,
        order.reference,
        result.paidAt ? new Date(result.paidAt) : new Date(),
      )
      return { status: 'paid' }
    }
    if (result.status === 'failed') {
      await markOrderFailed(db, order.reference)
      return { status: 'failed' }
    }
    return { status: 'pending' }
  })
