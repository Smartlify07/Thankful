import type { Message } from '@/db/schema'
import {
  giftDesignSchema,
  photoUploadSchema,
  shelfMessageSchema,
} from '@/lib/contracts'
import type {
  GiftDesign,
  GiftView,
  PhotoUpload,
  ShelfMessage,
} from '@/lib/contracts'
import type { ShelfMessageRow } from '@/server/repositories/messages'
import { MAX_PHOTOS } from '@/lib/photos'

/** Normalizes stored jsonb (including legacy `{}`) to a complete design. */
export function parseGiftDesign(value: unknown): GiftDesign {
  const parsed = giftDesignSchema.safeParse(value)
  return parsed.success ? parsed.data : giftDesignSchema.parse({})
}

/** Keeps only valid processed photo uploads (legacy rows may lack the column). */
export function parsePhotoData(value: unknown): PhotoUpload[] {
  if (!Array.isArray(value)) return []
  const photos: PhotoUpload[] = []
  for (const item of value) {
    if (photos.length >= MAX_PHOTOS) break
    const parsed = photoUploadSchema.safeParse(item)
    if (parsed.success) photos.push(parsed.data)
  }
  return photos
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
    photoData: parsePhotoData(row.photos),
    createdAt: row.createdAt.toISOString(),
    opensAt: toIso(row.opensAt),
    firstOpenedAt: toIso(row.firstOpenedAt),
  }
}

export function toShelfMessage(row: ShelfMessageRow): ShelfMessage {
  const message: ShelfMessage = {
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
  return shelfMessageSchema.parse(message)
}
