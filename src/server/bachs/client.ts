import { Bachs } from '@bachs/sdk'
import { formatMinorAsMoney, parseMoneyToMinor } from '@/lib/money'
import type {
  CheckoutState,
  CheckoutStatus,
  PaymentProvider,
} from './provider'
import { PaymentsUnavailableError } from './provider'

export function normalizeCheckoutStatus(status: string): CheckoutStatus {
  if (status === 'completed') return 'completed'
  if (status === 'expired') return 'expired'
  if (status === 'open') return 'open'
  return 'unknown'
}

type Dependencies = {
  apiKey: string
  /** Injected in tests; production builds the real SDK client. */
  client?: Bachs
}

/**
 * Bachs wants a display name with the customer email. The payment sheet only
 * collects an email, so the local part stands in ("ada.obi@…" → "ada obi");
 * the payer can still change it on the hosted page.
 */
export function displayNameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? ''
  const cleaned = local.replace(/[._-]+/g, ' ').trim()
  return cleaned || email
}

/**
 * Bachs-backed provider. Amounts leave as decimal strings ("500.00") and come
 * back the same way; kobo never crosses this boundary. The key decides the
 * environment: sk_sandbox_ → sandbox, sk_live_ → production.
 */
export function createBachsProvider({
  apiKey,
  client,
}: Dependencies): PaymentProvider {
  const bachs = client ?? new Bachs({ apiKey })

  return {
    async createCheckout(input, options) {
      try {
        const session = await bachs.checkoutSessions.create(
          {
            pricing: {
              currency: input.currency,
              amount: formatMinorAsMoney(input.amountKobo),
            },
            customer: {
              email: input.email,
              name: displayNameFromEmail(input.email),
            },
            reference: input.reference,
            metadata: { order_reference: input.reference },
            ...(input.successUrl ? { success_url: input.successUrl } : {}),
            ...(input.cancelUrl ? { cancel_url: input.cancelUrl } : {}),
          },
          { idempotencyKey: options.idempotencyKey },
        )
        return {
          checkoutId: session.checkout_id,
          checkoutUrl: session.checkout_url,
        }
      } catch (cause) {
        throw new PaymentsUnavailableError(undefined, { cause })
      }
    },

    async getCheckout(checkoutId): Promise<CheckoutState> {
      try {
        const checkout = await bachs.checkoutSessions.get(checkoutId)
        if (typeof checkout.amount !== 'string') {
          throw new PaymentsUnavailableError(
            'The checkout did not report an amount.',
          )
        }
        return {
          checkoutId: checkout.checkout_id,
          reference: checkout.reference ?? null,
          status: normalizeCheckoutStatus(checkout.status),
          amountKobo: parseMoneyToMinor(checkout.amount),
          currency: checkout.currency ?? null,
        }
      } catch (cause) {
        throw new PaymentsUnavailableError(undefined, { cause })
      }
    },
  }
}
