import { PREMIUM_CURRENCY, PREMIUM_PRICE_KOBO } from '@/lib/occasions'
import type { PaystackClient } from './client'

/**
 * Amount each reference was started with. The mock server is long-lived in
 * dev and e2e (`PAYSTACK_MOCK=1` only), so verify returns the real amount.
 */
const initializedAmounts = new Map<string, number>()

/**
 * Simulated Paystack behind the real interface. Enabled only by
 * PAYSTACK_MOCK=1 (local development and the e2e run). It "redirects" the
 * payer straight back to the callback with Paystack's query parameters and
 * confirms every reference as a successful payment.
 */
export function createMockPaystackClient(): PaystackClient {
  return {
    async initialize(input) {
      initializedAmounts.set(input.reference, input.amountKobo)
      const joiner = input.callbackUrl.includes('?') ? '&' : '?'
      return {
        authorizationUrl: `${input.callbackUrl}${joiner}trxref=${input.reference}&reference=${input.reference}`,
        reference: input.reference,
      }
    },
    async verify(reference) {
      return {
        status: 'success',
        reference,
        amountKobo: initializedAmounts.get(reference) ?? PREMIUM_PRICE_KOBO,
        currency: PREMIUM_CURRENCY,
        domain: 'test',
        paidAt: new Date().toISOString(),
      }
    },
  }
}
