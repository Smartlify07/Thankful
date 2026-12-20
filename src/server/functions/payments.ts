import { createServerFn } from '@tanstack/react-start'
import {
  orderStatusInputSchema,
  startCheckoutInputSchema,
} from '@/lib/contracts'
import { lockTimeProblem } from '@/lib/lock-time'
import { PREMIUM_CURRENCY, quoteNote } from '@/lib/occasions'
import { hashOwnerKey } from '@/lib/owner-key'
import { publicReturnUrls } from '@/lib/payment-return'
import { bachsFromEnv } from '@/server/bachs'
import { getDb } from '@/server/db'
import {
  isRateLimited,
  RateLimitError,
  rateLimitWindowStart,
} from '@/server/rate-limit'
import {
  attachCheckout,
  countOrdersCreatedSince,
  findOrderByReference,
  findUsableOrder,
  insertOrder,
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

      // Fail before writing an order when the deployment has no key.
      const { provider, mode } = bachsFromEnv()
      const origin = requestOrigin()
      const reference = newOrderReference()
      await insertOrder(db, {
        reference,
        ownerKeyHash,
        amountKobo: quote.totalKobo,
        currency: PREMIUM_CURRENCY,
        provider: 'bachs',
        email: data.email,
      })

      // The order and its reference exist first, so a lost response can be
      // recovered: the idempotency key is derived from the stored reference.
      const session = await provider.createCheckout(
        {
          email: data.email,
          reference,
          amountKobo: quote.totalKobo,
          currency: PREMIUM_CURRENCY,
          ...publicReturnUrls(origin),
        },
        { idempotencyKey: `checkout-${reference}` },
      )
      await attachCheckout(db, reference, session.checkoutId)

      // The simulation stands in for the payer and the webhook together; the
      // return page still only reads the order afterwards.
      if (mode === 'mock') await markOrderPaid(db, reference, new Date())
      return { reference, authorizationUrl: session.checkoutUrl }
    },
  )

/**
 * Reads what the webhook has already stored about an order. The success page
 * never marks an order paid: only a verified Bachs event can do that.
 */
export const orderStatus = createServerFn({ method: 'POST' })
  .validator(orderStatusInputSchema)
  .handler(async ({ data }): Promise<{ status: OrderConfirmation }> => {
    const order = await findOrderByReference(getDb(), data.reference)
    if (!order) return { status: 'missing' }
    return { status: order.status as OrderConfirmation }
  })
