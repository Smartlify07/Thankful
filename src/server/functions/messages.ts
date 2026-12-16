import { createServerFn } from '@tanstack/react-start'
import {
  createMessageInputSchema,
  deleteMyMessageInputSchema,
  giftTokenInputSchema,
  listMyMessagesInputSchema,
  markGiftOpenedInputSchema,
} from '@/lib/contracts'
import type { GiftView, ShelfMessage } from '@/lib/contracts'
import { generateGiftToken } from '@/lib/gift-token'
import { hashOwnerKey } from '@/lib/owner-key'
import { getDb } from '@/server/db'
import { toGiftView, toShelfMessage } from '@/server/mappers/messages'
import {
  isRateLimited,
  rateLimitWindowStart,
  RateLimitError,
} from '@/server/rate-limit'
import {
  countMessagesCreatedSince,
  findPublicMessageByToken,
  insertMessage,
  listMessagesByOwnerHash,
  markMessageOpened,
  softDeleteMessage,
} from '@/server/repositories/messages'

export const createMessage = createServerFn({ method: 'POST' })
  .validator(createMessageInputSchema)
  .handler(async ({ data }) => {
    const db = getDb()
    const ownerKeyHash = await hashOwnerKey(data.ownerKey)
    const recentCount = await countMessagesCreatedSince(
      db,
      ownerKeyHash,
      rateLimitWindowStart(),
    )
    if (isRateLimited(recentCount)) throw new RateLimitError()

    const row = await insertMessage(db, {
      token: generateGiftToken(),
      recipientName: data.recipientName,
      senderName: data.senderName,
      body: data.body,
      design: data.design,
      ownerKeyHash,
    })
    return { id: row.id, token: row.token, path: `/g/${row.token}` }
  })

export const getGiftByToken = createServerFn({ method: 'GET' })
  .validator(giftTokenInputSchema)
  .handler(async ({ data }): Promise<GiftView | null> => {
    const row = await findPublicMessageByToken(getDb(), data.token)
    return row ? toGiftView(row) : null
  })

export const markGiftOpened = createServerFn({ method: 'POST' })
  .validator(markGiftOpenedInputSchema)
  .handler(
    async ({
      data,
    }): Promise<{ firstOpenedAt: string; openCount: number } | null> => {
      const ua = data.meta?.ua
      const result = await markMessageOpened(
        getDb(),
        data.token,
        ua ? { ua } : {},
      )
      if (!result) return null
      return {
        firstOpenedAt: result.firstOpenedAt.toISOString(),
        openCount: result.openCount,
      }
    },
  )

export const listMyMessages = createServerFn({ method: 'GET' })
  .validator(listMyMessagesInputSchema)
  .handler(async ({ data }): Promise<ShelfMessage[]> => {
    const ownerKeyHash = await hashOwnerKey(data.ownerKey)
    const rows = await listMessagesByOwnerHash(getDb(), ownerKeyHash)
    return rows.map(toShelfMessage)
  })

export const deleteMyMessage = createServerFn({ method: 'POST' })
  .validator(deleteMyMessageInputSchema)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const ownerKeyHash = await hashOwnerKey(data.ownerKey)
    const ok = await softDeleteMessage(getDb(), data.id, ownerKeyHash)
    return { ok }
  })
