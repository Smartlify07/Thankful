import type {
  CheckoutState,
  PaymentProvider,
} from './provider'
import { PaymentsUnavailableError } from './provider'

/**
 * Simulated Bachs behind the real interface, enabled only by BACHS_MOCK=1
 * (local development and the e2e run). The "hosted page" is a redirect back to
 * the app with a checkout id, and every checkout reads as completed. The
 * caller marks the order paid itself in mock mode, so the return page still
 * only ever reads stored order state.
 */
export function createMockPaymentProvider(): PaymentProvider {
  const checkouts = new Map<string, CheckoutState>()

  return {
    async createCheckout(input) {
      const checkoutId = `chk_mock_${input.reference.slice(3, 19)}`
      checkouts.set(checkoutId, {
        checkoutId,
        reference: input.reference,
        status: 'open',
        amountKobo: input.amountKobo,
        currency: input.currency,
      })
      const base = input.successUrl ?? '/'
      const joiner = base.includes('?') ? '&' : '?'
      return {
        checkoutId,
        checkoutUrl: `${base}${joiner}checkout_id=${checkoutId}`,
      }
    },
    async getCheckout(checkoutId) {
      const checkout = checkouts.get(checkoutId)
      if (!checkout) {
        throw new PaymentsUnavailableError('Unknown mock checkout.')
      }
      return { ...checkout, status: 'completed' }
    },
  }
}
