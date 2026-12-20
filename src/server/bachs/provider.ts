/** What a checkout can be, reduced to the states Thankful acts on. */
export type CheckoutStatus = 'open' | 'completed' | 'expired' | 'unknown'

export type CreateCheckoutInput = {
  email: string
  /** Our order reference; Bachs keeps it unique per account for good. */
  reference: string
  amountKobo: number
  currency: string
  /** Only sent when the app has a public https origin. */
  successUrl?: string
  cancelUrl?: string
}

export type CheckoutState = {
  checkoutId: string
  reference: string | null
  status: CheckoutStatus
  amountKobo: number
  currency: string | null
}

/**
 * The narrow payment surface the app uses. The Bachs implementation talks to
 * the official SDK; the mock stands in for it in local runs and e2e.
 */
export interface PaymentProvider {
  createCheckout: (
    input: CreateCheckoutInput,
    options: { idempotencyKey: string },
  ) => Promise<{ checkoutId: string; checkoutUrl: string }>
  getCheckout: (checkoutId: string) => Promise<CheckoutState>
}

/** No payment key is configured on this deployment. */
export class PaymentsNotConfiguredError extends Error {
  readonly code = 'PAYMENTS_NOT_CONFIGURED'
  constructor() {
    super('Payments are not set up yet. Try again later.')
    this.name = 'PaymentsNotConfiguredError'
  }
}

/** The payment provider could not be reached or answered with an error. */
export class PaymentsUnavailableError extends Error {
  readonly code = 'PAYMENTS_UNAVAILABLE'
  constructor(
    message = 'The payment service did not respond. Try again in a moment.',
    options?: ErrorOptions,
  ) {
    super(message, options)
    this.name = 'PaymentsUnavailableError'
  }
}
