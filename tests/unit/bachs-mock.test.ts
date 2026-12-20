import { describe, expect, it } from 'vitest'
import { createMockPaymentProvider } from '@/server/bachs/mock'

const reference = `tk-${'a'.repeat(32)}`

describe('mock Bachs provider', () => {
  it('hands the payer a checkout URL that carries the checkout id', async () => {
    const provider = createMockPaymentProvider()
    const session = await provider.createCheckout(
      {
        email: 'ada@example.com',
        reference,
        amountKobo: 120_000,
        currency: 'NGN',
        successUrl: 'https://thankful.example/',
      },
      { idempotencyKey: `checkout-${reference}` },
    )
    expect(session.checkoutId).toMatch(/^chk_mock_/)
    expect(session.checkoutUrl).toBe(
      `https://thankful.example/?checkout_id=${session.checkoutId}`,
    )
    expect(await provider.getCheckout(session.checkoutId)).toMatchObject({
      reference,
      status: 'completed',
      amountKobo: 120_000,
      currency: 'NGN',
    })
  })

  it('falls back to a relative URL and always completes', async () => {
    const provider = createMockPaymentProvider()
    const session = await provider.createCheckout(
      { email: 'ada@example.com', reference, amountKobo: 50_000, currency: 'NGN' },
      { idempotencyKey: `checkout-${reference}` },
    )
    expect(session.checkoutUrl).toBe(`/?checkout_id=${session.checkoutId}`)
    expect((await provider.getCheckout(session.checkoutId)).status).toBe(
      'completed',
    )
    await expect(provider.getCheckout('chk_missing')).rejects.toThrow()
  })
})
