import { createBachsProvider } from './client'
import { createMockPaymentProvider } from './mock'
import type { PaymentProvider } from './provider'
import { PaymentsNotConfiguredError } from './provider'

export type PaymentsMode = 'mock' | 'sandbox' | 'live'

/**
 * The payment provider for this run. BACHS_MOCK=1 is for local runs and e2e
 * only; a real deployment needs BACHS_API_KEY and never the mock.
 */
export function bachsFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): { provider: PaymentProvider; mode: PaymentsMode } {
  if (env.BACHS_MOCK === '1') {
    return { provider: createMockPaymentProvider(), mode: 'mock' }
  }
  const apiKey = env.BACHS_API_KEY
  if (!apiKey) throw new PaymentsNotConfiguredError()
  return {
    provider: createBachsProvider({ apiKey }),
    mode: apiKey.startsWith('sk_live_') ? 'live' : 'sandbox',
  }
}

/** The endpoint's signing secret (whsec_…), never the API key. */
export function webhookSecretFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  return env.BACHS_WEBHOOK_SECRET || null
}

export type { PaymentProvider } from './provider'
