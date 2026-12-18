import { useCallback, useMemo, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { GiftView, ShelfMessage } from '@/lib/contracts'
import type { Draft } from '@/lib/draft-schema'
import { createMessage } from '@/server/functions/messages'
import { draftHasContent, useComposer } from './use-composer'
import { useDrafts } from './use-drafts'
import { useOwnerKey } from './use-owner-key'
import { usePendingToss } from './use-pending-toss'
import { useShelf } from './use-shelf'

export type ShelfEntry =
  | { kind: 'draft'; key: string; date: string; draft: Draft }
  | { kind: 'note'; key: string; date: string; message: ShelfMessage }

export type ShareNote = {
  recipientName: string
  senderName: string
  body: string
  design: GiftView['design']
  createdAt: string
  token: string
  path: string
}

function displayName(draft: Draft): string {
  return draft.recipientName.trim() || 'a no-name'
}

function friendlySendError(error: unknown): string {
  const message = error instanceof Error ? error.message : ''
  if (/too many notes|RATE_LIMITED/i.test(message)) {
    return 'That is 30 notes this hour — take a breather, then try again.'
  }
  return 'Couldn’t seal that sheet. Check your connection and try again.'
}

/** Desk state: composer + drafts, sent shelf, send flow, toss/undo, share. */
export function useDesk() {
  const ownerKey = useOwnerKey()
  const drafts = useDrafts()
  const composer = useComposer(drafts)
  const shelf = useShelf(ownerKey)
  const queryClient = useQueryClient()
  const toss = usePendingToss()
  const [shareNote, setShareNote] = useState<ShareNote | null>(null)

  const draftRef = useRef(composer.draft)
  draftRef.current = composer.draft
  const { removeDraft, saveDraft } = drafts
  const { resetSheet, replaceSheet } = composer

  const sendMutation = useMutation({
    mutationFn: async (snapshot: Draft) => {
      if (!ownerKey) throw new Error('This device is not ready yet.')
      return createMessage({
        data: {
          ownerKey,
          recipientName: snapshot.recipientName,
          senderName: snapshot.senderName,
          body: snapshot.body,
          design: snapshot.design,
        },
      })
    },
    onSuccess: async (created, snapshot) => {
      await removeDraft(snapshot.id).catch(() => undefined)
      setShareNote({
        recipientName: snapshot.recipientName.trim(),
        senderName: snapshot.senderName.trim(),
        body: snapshot.body,
        design: snapshot.design,
        createdAt: new Date().toISOString(),
        token: created.token,
        path: created.path,
      })
      resetSheet()
      await queryClient.invalidateQueries({ queryKey: ['shelf', ownerKey] })
    },
  })

  const send = useCallback(() => {
    const snapshot = draftRef.current
    if (!snapshot.recipientName.trim() || !snapshot.body.trim()) return
    sendMutation.mutate({
      ...snapshot,
      design: {
        sheet: snapshot.design.sheet,
        stickers: [...snapshot.design.stickers],
      },
    })
  }, [sendMutation])

  const handleSheetTossed = useCallback(() => {
    const tossed = draftRef.current
    resetSheet()
    if (!draftHasContent(tossed)) return
    toss.schedule({
      kind: 'draft',
      id: tossed.id,
      label: `Tossed ${displayName(tossed)}'s sheet into the bin.`,
      commit: () => removeDraft(tossed.id),
      undo: () => {
        if (!draftHasContent(draftRef.current)) replaceSheet(tossed)
        else void saveDraft(tossed)
      },
    })
  }, [removeDraft, replaceSheet, resetSheet, saveDraft, toss])

  const openDraft = useCallback(
    (draft: Draft) => replaceSheet(draft),
    [replaceSheet],
  )

  const tossDraft = useCallback(
    (draft: Draft) => {
      toss.schedule({
        kind: 'draft',
        id: draft.id,
        label: `Tossed ${displayName(draft)}'s draft into the bin.`,
        commit: () => removeDraft(draft.id),
        undo: () => undefined,
      })
    },
    [removeDraft, toss],
  )

  const shareMessage = useCallback((message: ShelfMessage) => {
    setShareNote({
      recipientName: message.recipientName,
      senderName: message.senderName,
      body: message.body,
      design: message.design,
      createdAt: message.createdAt,
      token: message.token,
      path: `/g/${message.token}`,
    })
  }, [])

  const tossNote = useCallback(
    (message: ShelfMessage) => {
      toss.schedule({
        kind: 'note',
        id: message.id,
        label: `Tossed ${message.recipientName}'s note into the bin.`,
        commit: async () => {
          await shelf.removeMessage(message.id)
          await shelf.invalidate()
        },
        undo: () => undefined,
      })
    },
    [shelf, toss],
  )

  const shelfEntries = useMemo(() => {
    const hiddenId = toss.pending?.id ?? null
    const activeId = composer.draft.id
    const entries: ShelfEntry[] = []
    for (const draft of drafts.drafts) {
      if (
        draft.id === activeId ||
        draft.id === hiddenId ||
        !draftHasContent(draft)
      ) {
        continue
      }
      entries.push({
        kind: 'draft',
        key: `draft:${draft.id}`,
        date: draft.updatedAt,
        draft,
      })
    }
    for (const message of shelf.messages) {
      if (message.id === hiddenId) continue
      entries.push({
        kind: 'note',
        key: `note:${message.id}`,
        date: message.createdAt,
        message,
      })
    }
    entries.sort((a, b) => b.date.localeCompare(a.date))
    return entries
  }, [composer.draft.id, drafts.drafts, shelf.messages, toss.pending])

  const canSend =
    Boolean(ownerKey) &&
    Boolean(composer.draft.recipientName.trim()) &&
    Boolean(composer.draft.body.trim())

  return {
    draft: composer.draft,
    updateField: composer.update,
    occasion: composer.draft.design.occasion ?? null,
    setOccasion: composer.setOccasion,
    saveState: composer.saveState,
    canSend,
    canToss: draftHasContent(composer.draft),
    isSending: sendMutation.isPending,
    sendError: sendMutation.error ? friendlySendError(sendMutation.error) : null,
    send,
    handleSheetTossed,
    shelfEntries,
    shelfReady: drafts.ready && (!ownerKey || !shelf.isLoading),
    shelfError: shelf.isError,
    openDraft,
    tossDraft,
    shareMessage,
    tossNote,
    shareNote,
    closeShare: () => setShareNote(null),
    pending: toss.pending,
    undo: toss.undo,
    dismissUndo: toss.commitPending,
  }
}
