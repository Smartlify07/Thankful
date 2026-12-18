import { describe, expect, it } from 'vitest'
import { createMockPaystackClient } from '@/server/paystack/mock'

const reference = `tk-${'a'.repeat(32)}`

describe('mock Paystack client', () => {
  it('remembers the amount each reference was started with', async () => {
    const client = createMockPaystackClient()
    const session = await client.initialize({
      email: 'ada@example.com',
      amountKobo: 120_000,
      reference,
      callbackUrl: 'http://localhost:4310/',
      cancelUrl: 'http://localhost:4310/',
    })
    expect(session.authorizationUrl).toContain(`reference=${reference}`)
    expect(session.authorizationUrl).toContain('trxref=')
    const verified = await client.verify(reference)
    expect(verified).toMatchObject({
      status: 'success',
      reference,
      amountKobo: 120_000,
      currency: 'NGN',
    })
  })

  it('falls back to the base price for an unknown reference', async () => {
    const client = createMockPaystackClient()
    const verified = await client.verify(`tk-${'b'.repeat(32)}`)
    expect(verified.status).toBe('success')
    expect(verified.amountKobo).toBe(50_000)
  })
})
