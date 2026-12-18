import { describe, expect, it } from 'vitest'
import { ORDER_REFERENCE_PATTERN } from '@/lib/occasions'
import { orderRejection, PremiumRequiredError } from '@/server/premium'
import { newOrderReference } from '@/server/repositories/orders'

const hash = 'owner-hash'
const paid = { status: 'paid', ownerKeyHash: hash, amountKobo: 50_000, currency: 'NGN' }

describe('orderRejection', () => {
  it('accepts a paid ₦500 order that belongs to this device', () => {
    expect(orderRejection(paid, hash)).toBeNull()
    expect(orderRejection({ ...paid, amountKobo: 60_000 }, hash)).toBeNull()
  })

  it('explains every reason an order cannot seal a premium note', () => {
    expect(orderRejection(null, hash)).toMatch(/could not be found/)
    expect(orderRejection({ ...paid, ownerKeyHash: 'someone-else' }, hash)).toMatch(
      /another device/,
    )
    expect(orderRejection({ ...paid, amountKobo: 100 }, hash)).toMatch(/₦500/)
    expect(orderRejection({ ...paid, currency: 'USD' }, hash)).toMatch(/₦500/)
    expect(orderRejection({ ...paid, status: 'consumed' }, hash)).toMatch(/already been used/)
    expect(orderRejection({ ...paid, status: 'pending' }, hash)).toMatch(/not confirmed yet/)
  })

  it('exposes a stable code for the client', () => {
    expect(new PremiumRequiredError().code).toBe('PREMIUM_REQUIRED')
  })
})

describe('newOrderReference', () => {
  it('makes an unguessable reference in the Paystack-safe format', () => {
    for (let i = 0; i < 20; i += 1) {
      expect(newOrderReference()).toMatch(ORDER_REFERENCE_PATTERN)
    }
    expect(new Set(Array.from({ length: 50 }, () => newOrderReference())).size).toBe(50)
  })
})
