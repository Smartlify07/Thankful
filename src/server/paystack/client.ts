export type PaystackInitializeInput = {
  email: string
  amountKobo: number
  reference: string
  callbackUrl: string
  cancelUrl: string
}

export type PaystackVerification = {
  status: 'success' | 'failed' | 'ongoing'
  reference: string
  amountKobo: number
  currency: string
  domain: 'test' | 'live' | null
  paidAt: string | null
}

export interface PaystackClient {
  initialize: (
    input: PaystackInitializeInput,
  ) => Promise<{ authorizationUrl: string; reference: string }>
  verify: (reference: string) => Promise<PaystackVerification>
}

/** Paystack could not be reached or answered with an error. */
export class PaystackApiError extends Error {
  readonly code = 'PAYSTACK_UNAVAILABLE'
  constructor(
    message = 'The payment service did not respond. Try again in a moment.',
  ) {
    super(message)
    this.name = 'PaystackApiError'
  }
}

type Dependencies = {
  secretKey: string
  baseUrl?: string
  fetchImpl?: typeof fetch
}

type Envelope<T> = { status?: boolean; message?: string; data?: T }

type InitializeData = { authorization_url: string; reference: string }
type VerifyData = {
  status: string
  reference: string
  amount: number | string
  currency: string
  domain?: string | null
  paid_at?: string | null
  paidAt?: string | null
}

function normalizeStatus(status: string): PaystackVerification['status'] {
  if (status === 'success') return 'success'
  if (status === 'failed' || status === 'abandoned' || status === 'reversed') {
    return 'failed'
  }
  return 'ongoing'
}

async function call<T>(
  fetchImpl: typeof fetch,
  secretKey: string,
  url: string,
  init: RequestInit = {},
): Promise<T> {
  let response: Response
  try {
    response = await fetchImpl(url, {
      ...init,
      headers: {
        authorization: `Bearer ${secretKey}`,
        'content-type': 'application/json',
      },
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new PaystackApiError()
  }
  const payload = (await response.json().catch(() => null)) as Envelope<T> | null
  if (!response.ok || !payload?.status || !payload.data) {
    throw new PaystackApiError(
      typeof payload?.message === 'string' && payload.message
        ? payload.message
        : undefined,
    )
  }
  return payload.data
}

/** Real client for Paystack's Transactions API. Amounts are always in kobo. */
export function createPaystackClient({
  secretKey,
  baseUrl = 'https://api.paystack.co',
  fetchImpl = fetch,
}: Dependencies): PaystackClient {
  return {
    async initialize(input) {
      const data = await call<InitializeData>(
        fetchImpl,
        secretKey,
        `${baseUrl}/transaction/initialize`,
        {
          method: 'POST',
          body: JSON.stringify({
            email: input.email,
            amount: input.amountKobo,
            reference: input.reference,
            callback_url: input.callbackUrl,
            currency: 'NGN',
            metadata: { cancel_action: input.cancelUrl },
          }),
        },
      )
      if (!data.authorization_url) throw new PaystackApiError()
      return {
        authorizationUrl: data.authorization_url,
        reference: data.reference || input.reference,
      }
    },
    async verify(reference) {
      const data = await call<VerifyData>(
        fetchImpl,
        secretKey,
        `${baseUrl}/transaction/verify/${encodeURIComponent(reference)}`,
      )
      const paidAt = data.paid_at ?? data.paidAt ?? null
      return {
        status: normalizeStatus(data.status),
        reference: data.reference,
        amountKobo: Number(data.amount),
        currency: data.currency,
        domain: data.domain === 'test' || data.domain === 'live' ? data.domain : null,
        paidAt,
      }
    },
  }
}
