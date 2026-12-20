import { createFileRoute } from '@tanstack/react-router'
import { BachsWebhookError, webhooks } from '@bachs/sdk'
import { bachsFromEnv, webhookSecretFromEnv } from '@/server/bachs'
import {
  processBachsEvent,
  readBachsEvent,
} from '@/server/bachs/process-event'
import { getDb } from '@/server/db'
import {
  beginPaymentEvent,
  finishPaymentEvent,
  fulfilOrderFromEvent,
} from '@/server/repositories/payment-events'
import {
  findOrderByCheckoutId,
  findOrderByReference,
} from '@/server/repositories/orders'

/**
 * Bachs webhook. The raw body is verified before any parsing, the event id is
 * stored before acting, and the order is only marked paid after the checkout
 * itself says completed for the expected amount and currency.
 */
export const Route = createFileRoute('/api/bachs/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = webhookSecretFromEnv()
        if (!secret) {
          return new Response('Webhook is not configured', { status: 500 })
        }

        const rawBody = await request.text()
        let event: unknown
        try {
          event = webhooks.constructEvent(rawBody, request.headers, secret)
        } catch (cause) {
          if (cause instanceof BachsWebhookError) {
            return new Response('Invalid signature', { status: 400 })
          }
          return new Response('Could not read webhook', { status: 400 })
        }

        const parsed = readBachsEvent(event)
        if (!parsed) return new Response('OK')

        const db = getDb()
        const { provider } = bachsFromEnv()
        try {
          const outcome = await processBachsEvent(parsed, {
            beginEvent: (item) =>
              beginPaymentEvent(db, {
                eventId: item.id,
                type: item.type,
                payload: event as Record<string, unknown>,
              }),
            findOrder: async (item) => {
              const byReference = item.reference
                ? await findOrderByReference(db, item.reference)
                : null
              if (byReference || !item.checkoutId) return byReference
              return findOrderByCheckoutId(db, item.checkoutId)
            },
            getCheckout: (checkoutId) => provider.getCheckout(checkoutId),
            fulfil: async (item, order) => {
              await fulfilOrderFromEvent(db, {
                eventId: item.id,
                reference: order.reference,
                paidAt: new Date(),
                note: `Paid by ${item.type}`,
              })
            },
            finish: (item, note) => finishPaymentEvent(db, item.id, note),
          })
          if (outcome === 'pending') {
            return new Response('Checkout not completed yet', { status: 503 })
          }
          return new Response('OK')
        } catch {
          // Bachs retries 5xx; never swallow a handling failure as success.
          return new Response('Could not handle event', { status: 500 })
        }
      },
    },
  },
})
