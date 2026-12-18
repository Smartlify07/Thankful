import { describe, expect, it, vi } from 'vitest'
import { PREMIUM_PRICE_KOBO } from '@/lib/occasions'
import { createMockPaystackClient } from '@/server/paystack/mock'
import { createPaystackClient, PaystackApiError } from '@/server/paystack/client'

const input = {
  email: 'ada@example.com',
  amountKobo: PREMIUM_PRICE_KOBO,
  reference: `tk-${'a'.repeat(32)}`,
  callbackUrl: 'http://localhost:4310/',
  cancelUrl: 'http://localhost:4310/',
}

function respondWith(body: unknown, ok = true) {
  return vi.fn(
    async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 }),
  )
}

describe('createPaystackClient', () => {
  it('initializes with the kobo amount and returns the hosted checkout url', async () => {
    const fetchImpl = respondWith({
      status: true,
      data: {
        authorization_url: 'https://checkout.paystack.com/abc',
        access_code: 'abc',
        reference: input.reference,
      },
    })
    const client = createPaystackClient({
      secretKey: 'sk_test_x',
      fetchImpl: fetchImpl,
    })
    const result = await client.initialize(input)
    expect(result).toEqual({
      authorizationUrl: 'https://checkout.paystack.com/abc',
      reference: input.reference,
    })
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toBe('https://api.paystack.co/transaction/initialize')
    expect(JSON.parse(String(init.body))).toEqual({
      email: input.email,
      amount: PREMIUM_PRICE_KOBO,
      reference: input.reference,
      callback_url: input.callbackUrl,
      currency: 'NGN',
      metadata: { cancel_action: input.cancelUrl },
    })
  })

  it('reads the transaction status from data, not the envelope', async () => {
    const fetchImpl = respondWith({
      status: true,
      data: {
        status: 'success',
        reference: input.reference,
        amount: PREMIUM_PRICE_KOBO,
        currency: 'NGN',
        domain: 'test',
        paid_at: '2026-12-17T10:00:00.000Z',
      },
    })
    const client = createPaystackClient({
      secretKey: 'sk_test_x',
      fetchImpl: fetchImpl,
    })
    expect(await client.verify(input.reference)).toEqual({
      status: 'success',
      reference: input.reference,
      amountKobo: PREMIUM_PRICE_KOBO,
      currency: 'NGN',
      domain: 'test',
      paidAt: '2026-12-17T10:00:00.000Z',
    })
  })

  it('maps abandoned to failed and anything unfinished to ongoing', async () => {
    const mk = (status: string) =>
      createPaystackClient({
        secretKey: 'sk_test_x',
        fetchImpl: respondWith({
          status: true,
          data: { status, amount: 0, currency: 'NGN' },
        }),
      }).verify(input.reference)
    expect((await mk('abandoned')).status).toBe('failed')
    expect((await mk('ongoing')).status).toBe('ongoing')
  })

  it('turns network failures and API errors into PaystackApiError', async () => {
    const offline = createPaystackClient({
      secretKey: 'sk_test_x',
      fetchImpl: vi.fn(async () => {
        throw new Error('ECONNREFUSED')
      }),
    })
    await expect(offline.verify(input.reference)).rejects.toBeInstanceOf(
      PaystackApiError,
    )
    const rejected = createPaystackClient({
      secretKey: 'sk_test_x',
      fetchImpl: respondWith(
        { status: false, message: 'invalid key' },
        false,
      ),
    })
    await expect(rejected.initialize(input)).rejects.toThrow(/invalid key/)
  })
})

describe('createMockPaystackClient', () => {
  it('sends the payer straight to the callback with Paystack-style params', async () => {
    const client = createMockPaystackClient()
    const result = await client.initialize(input)
    expect(result.authorizationUrl).toBe(
      `http://localhost:4310/?trxref=${input.reference}&reference=${input.reference}`,
    )
    expect((await client.verify(input.reference)).status).toBe('success')
  })
})
