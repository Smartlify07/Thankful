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
import { formatNaira, quoteNote } from '@/lib/occasions'
import { hashOwnerKey } from '@/lib/owner-key'
import { ownerHashesForRequest } from '@/server/auth/session'
import { getDb } from '@/server/db'
import { toGiftView, toShelfMessage } from '@/server/mappers/messages'
import { sealPremiumNote } from '@/server/premium-seal'
import { PremiumRequiredError } from '@/server/premium'
import {
  isRateLimited,
  rateLimitWindowStart,
  RateLimitError,
} from '@/server/rate-limit'
import {
  countMessagesCreatedSince,
  findPublicMessageByToken,
  insertMessage,
  listMessagesByOwnerHashes,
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

    const token = generateGiftToken()
    const quote = quoteNote({
      design: data.design,
      opensAt: data.opensAt ?? null,
    })
    if (quote.totalKobo > 0) {
      if (!data.orderReference) {
        throw new PremiumRequiredError(
          `That note needs a ${formatNaira(quote.totalNaira)} payment first.`,
        )
      }
      const sealed = await sealPremiumNote(
        db,
        {
          token,
          recipientName: data.recipientName,
          senderName: data.senderName,
          body: data.body,
          design: data.design,
          photos: data.photos,
          ownerKeyHash,
          opensAt: data.opensAt ? new Date(data.opensAt) : null,
          orderReference: data.orderReference,
        },
        ownerKeyHash,
      )
      return { id: sealed.id, token: sealed.token, path: `/g/${sealed.token}` }
    }

    const row = await insertMessage(db, {
      token,
      recipientName: data.recipientName,
      senderName: data.senderName,
      body: data.body,
      design: data.design,
      photos: data.photos,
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
    const hashes = await ownerHashesForRequest(ownerKeyHash)
    const rows = await listMessagesByOwnerHashes(getDb(), hashes)
    return rows.map(toShelfMessage)
  })

export const deleteMyMessage = createServerFn({ method: 'POST' })
  .validator(deleteMyMessageInputSchema)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const ownerKeyHash = await hashOwnerKey(data.ownerKey)
    const hashes = await ownerHashesForRequest(ownerKeyHash)
    const ok = await softDeleteMessage(getDb(), data.id, hashes)
    return { ok }
  })
