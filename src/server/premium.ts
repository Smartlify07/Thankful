import { PREMIUM_CURRENCY, PREMIUM_PRICE_KOBO } from '@/lib/occasions'

/** The client tried to seal a premium note without a usable payment. */
export class PremiumRequiredError extends Error {
  readonly code = 'PREMIUM_REQUIRED'
  constructor(message = 'That box needs a ₦500 payment first.') {
    super(message)
    this.name = 'PremiumRequiredError'
  }
}

export type UsableOrder = {
  status: string
  ownerKeyHash: string
  amountKobo: number
  currency: string
}

/** Why an order cannot pay for this device's premium note, or null when it can. */
export function orderRejection(
  order: UsableOrder | null,
  ownerKeyHash: string,
): string | null {
  if (!order) {
    return 'That payment could not be found. Pay again to seal this box.'
  }
  if (order.ownerKeyHash !== ownerKeyHash) {
    return 'That payment was made on another device.'
  }
  if (order.amountKobo < PREMIUM_PRICE_KOBO || order.currency !== PREMIUM_CURRENCY) {
    return 'That payment was not for ₦500.'
  }
  if (order.status === 'consumed') {
    return 'That payment has already been used on another note.'
  }
  if (order.status !== 'paid') {
    return 'Payment is not confirmed yet. Give it a moment, then seal again.'
  }
  return null
}
