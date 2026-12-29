import { useCallback, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { GiftDesign, PhotoUpload } from '@/lib/contracts'
import type { Draft } from '@/lib/draft-schema'
import { cloneDraft } from '@/lib/draft-schema'
import { giftPhotosForDraft } from '@/lib/studio/decor'
import { createMessage } from '@/server/functions/messages'

export type ShareNote = {
  recipientName: string
  senderName: string
  body: string
  design: GiftDesign
  /** Photo bytes for the offline file; fetched later when absent. */
  photos?: PhotoUpload[]
  opensAt: string | null
  createdAt: string
  token: string
  path: string
}

/** A clean copy of the design that is safe to send or keep in the share dialog. */
export function designForSend(design: GiftDesign): GiftDesign {
  const next: GiftDesign = {
    sheet: design.sheet,
    stickers: [...design.stickers],
  }
  if (design.occasion) next.occasion = design.occasion
  if (design.stamps?.length) {
    next.stamps = design.stamps.map((stamp) => ({ ...stamp }))
  }
  if (design.photos?.length) {
    next.photos = design.photos.map((photo) => ({ ...photo }))
  }
  return next
}

/** The draft as the server expects it: text, design and photo bytes. */
export function toSendInput(draft: Draft) {
  return {
    recipientName: draft.recipientName,
    senderName: draft.senderName,
    body: draft.body,
    design: designForSend(draft.design),
    photos: giftPhotosForDraft(draft),
    ...(draft.opensAt ? { opensAt: draft.opensAt } : {}),
  }
}

function friendlySendError(error: unknown): string {
  const message = error instanceof Error ? error.message : ''
  if (/too many notes/i.test(message)) {
    return 'That is 30 notes this hour — take a breather, then try again.'
  }
  return 'Couldn’t seal that sheet. Check your connection and try again.'
}

type Args = {
  ownerKey: string | null
  draft: Draft
  resetSheet: () => void
  onRemoveDraft: (id: string) => Promise<void>
}

/** Sealing: the draft goes to the server and becomes a share link. */
export function useSendNote({
  ownerKey,
  draft,
  resetSheet,
  onRemoveDraft,
}: Args) {
  const queryClient = useQueryClient()
  const [shareNote, setShareNote] = useState<ShareNote | null>(null)
  const draftRef = useRef(draft)
  draftRef.current = draft

  const mutation = useMutation({
    mutationFn: async (snapshot: Draft) => {
      if (!ownerKey) throw new Error('This device is not ready yet.')
      return createMessage({
        data: {
          ownerKey,
          ...toSendInput(snapshot),
        },
      })
    },
    onSuccess: async (created, snapshot) => {
      await onRemoveDraft(snapshot.id).catch(() => undefined)
      setShareNote({
        recipientName: snapshot.recipientName.trim(),
        senderName: snapshot.senderName.trim(),
        body: snapshot.body,
        design: designForSend(snapshot.design),
        photos: giftPhotosForDraft(snapshot),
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

  const seal = useCallback((): boolean => {
    const snapshot = draftRef.current
    if (!snapshot.recipientName.trim() || !snapshot.body.trim()) return false
    mutation.mutate(cloneDraft(snapshot))
    return true
  }, [mutation])

  return {
    seal,
    shareNote,
    setShareNote,
    closeShare: () => setShareNote(null),
    isSending: mutation.isPending,
    sendError: mutation.error ? friendlySendError(mutation.error) : null,
  }
}
