import {
  PREMIUM_CURRENCY,
  PREMIUM_PRICE_KOBO,
  formatNaira,
} from '@/lib/occasions'

/** The client tried to seal a paid note without a usable payment. */
export class PremiumRequiredError extends Error {
  readonly code = 'PREMIUM_REQUIRED'
  constructor(message = 'That needs a payment first.') {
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

/** Why an order cannot pay for this device's note, or null when it can. */
export function orderRejection(
  order: UsableOrder | null,
  ownerKeyHash: string,
  requiredKobo: number = PREMIUM_PRICE_KOBO,
): string | null {
  if (!order) {
    return 'That payment could not be found. Seal again to pay for this note.'
  }
  if (order.ownerKeyHash !== ownerKeyHash) {
    return 'That payment was made on another device.'
  }
  if (order.amountKobo < requiredKobo) {
    const needed = formatNaira(Math.ceil(requiredKobo / 100))
    return `That payment doesn't cover this note's extras (${needed} needed). Seal again to pay the rest.`
  }
  if (order.currency !== PREMIUM_CURRENCY) {
    return 'That payment was not in naira.'
  }
  if (order.status === 'consumed') {
    return 'That payment has already been used on another note.'
  }
  if (order.status !== 'paid') {
    return 'Payment is not confirmed yet. Give it a moment, then seal again.'
  }
  return null
}
