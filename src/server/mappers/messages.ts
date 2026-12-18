import type { Message } from '@/db/schema'
import { giftDesignSchema } from '@/lib/contracts'
import type { GiftDesign, GiftView, ShelfMessage } from '@/lib/contracts'

/** Normalizes stored jsonb (including legacy `{}`) to a complete design. */
export function parseGiftDesign(value: unknown): GiftDesign {
  const parsed = giftDesignSchema.safeParse(value)
  return parsed.success ? parsed.data : giftDesignSchema.parse({})
}

function toIso(value: Date | null): string | null {
  return value ? value.toISOString() : null
}

/** Whitelisted public projection — never includes ownerKeyHash/id/deletedAt. */
export function toGiftView(row: Message): GiftView {
  return {
    token: row.token,
    recipientName: row.recipientName,
    senderName: row.senderName,
    body: row.body,
    design: parseGiftDesign(row.design),
    createdAt: row.createdAt.toISOString(),
    opensAt: toIso(row.opensAt),
    firstOpenedAt: toIso(row.firstOpenedAt),
  }
}

export function toShelfMessage(row: Message): ShelfMessage {
  return {
    id: row.id,
    token: row.token,
    recipientName: row.recipientName,
    senderName: row.senderName,
    body: row.body,
    design: parseGiftDesign(row.design),
    createdAt: row.createdAt.toISOString(),
    expiresAt: toIso(row.expiresAt),
    opensAt: toIso(row.opensAt),
    firstOpenedAt: toIso(row.firstOpenedAt),
    openCount: row.openCount,
  }
}
