import { createPaystackClient } from './client'
import type { PaystackClient } from './client'
import { createMockPaystackClient } from './mock'

export type PaystackMode = 'mock' | 'test' | 'live'

/** Payments are not available on this deployment until a key is configured. */
export class PaystackNotConfiguredError extends Error {
  readonly code = 'PAYSTACK_NOT_CONFIGURED'
  constructor() {
    super('Payments are not set up yet. Try again later.')
    this.name = 'PaystackNotConfiguredError'
  }
}

export function paystackFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): { client: PaystackClient; mode: PaystackMode } {
  if (env.PAYSTACK_MOCK === '1') {
    return { client: createMockPaystackClient(), mode: 'mock' }
  }
  const secretKey = env.PAYSTACK_SECRET_KEY
  if (!secretKey) throw new PaystackNotConfiguredError()
  return {
    client: createPaystackClient({ secretKey }),
    mode: secretKey.startsWith('sk_live_') ? 'live' : 'test',
  }
}
