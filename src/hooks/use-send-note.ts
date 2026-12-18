import { useCallback, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { GiftView } from '@/lib/contracts'
import type { Draft } from '@/lib/draft-schema'
import { isPremiumNote } from '@/lib/occasions'
import { createMessage } from '@/server/functions/messages'

export type ShareNote = {
  recipientName: string
  senderName: string
  body: string
  design: GiftView['design']
  opensAt: string | null
  createdAt: string
  token: string
  path: string
}

/** The draft as the server expects it: only the design fields we support travel. */
export function toSendInput(draft: Draft, orderReference?: string) {
  const { occasion } = draft.design
  return {
    recipientName: draft.recipientName,
    senderName: draft.senderName,
    body: draft.body,
    design: {
      sheet: draft.design.sheet,
      stickers: [...draft.design.stickers],
      ...(occasion ? { occasion } : {}),
    },
    ...(draft.opensAt ? { opensAt: draft.opensAt } : {}),
    ...(orderReference ? { orderReference } : {}),
  }
}

function friendlySendError(error: unknown): string {
  const message = error instanceof Error ? error.message : ''
  if (/too many notes/i.test(message)) {
    return 'That is 30 notes this hour — take a breather, then try again.'
  }
  if (/payment|₦500/i.test(message)) return message
  return 'Couldn’t seal that sheet. Check your connection and try again.'
}

type Args = {
  ownerKey: string | null
  draft: Draft
  resetSheet: () => void
  onRemoveDraft: (id: string) => Promise<void>
}

/** Sealing: free notes go straight to the server; premium notes arrive with an order. */
export function useSendNote({ ownerKey, draft, resetSheet, onRemoveDraft }: Args) {
  const queryClient = useQueryClient()
  const [shareNote, setShareNote] = useState<ShareNote | null>(null)
  const draftRef = useRef(draft)
  draftRef.current = draft

  const mutation = useMutation({
    mutationFn: async (input: { snapshot: Draft; orderReference?: string }) => {
      if (!ownerKey) throw new Error('This device is not ready yet.')
      return createMessage({
        data: {
          ownerKey,
          ...toSendInput(input.snapshot, input.orderReference),
        },
      })
    },
    onSuccess: async (created, input) => {
      const snapshot = input.snapshot
      await onRemoveDraft(snapshot.id).catch(() => undefined)
      setShareNote({
        recipientName: snapshot.recipientName.trim(),
        senderName: snapshot.senderName.trim(),
        body: snapshot.body,
        design: toSendInput(snapshot).design,
        opensAt: snapshot.opensAt ?? null,
        createdAt: new Date().toISOString(),
        token: created.token,
        path: created.path,
      })
      resetSheet()
      if (ownerKey) {
        await queryClient.invalidateQueries({ queryKey: ['shelf', ownerKey] })
      }
    },
  })

  const seal = useCallback(
    (orderReference?: string): boolean => {
      const snapshot = draftRef.current
      if (!snapshot.recipientName.trim() || !snapshot.body.trim()) return false
      mutation.mutate({
        snapshot: {
          ...snapshot,
          design: { ...snapshot.design, stickers: [...snapshot.design.stickers] },
        },
        orderReference,
      })
      return true
    },
    [mutation],
  )

  const send = useCallback(() => {
    const snapshot = draftRef.current
    if (!snapshot.recipientName.trim() || !snapshot.body.trim()) return
    if (isPremiumNote(snapshot)) return
    seal()
  }, [seal])

  /** Seals the draft a payment was started for. False when that draft is gone. */
  const sealWithOrder = useCallback(
    (orderReference: string, draftId: string): boolean =>
      draftRef.current.id === draftId && seal(orderReference),
    [seal],
  )

  return {
    send,
    seal,
    sealWithOrder,
    shareNote,
    setShareNote,
    closeShare: () => setShareNote(null),
    isSending: mutation.isPending,
    sendError: mutation.error ? friendlySendError(mutation.error) : null,
  }
}
