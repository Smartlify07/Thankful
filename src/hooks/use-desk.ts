import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { writeActiveDraft } from '@/lib/active-draft'
import { browserStorage } from '@/lib/checkout-state'
import type { ShelfMessage } from '@/lib/contracts'
import type { Draft } from '@/lib/draft-schema'
import { cloneDraft } from '@/lib/draft-schema'
import { lockTimeProblem } from '@/lib/lock-time'
import { formatNaira, getOccasion, quoteNote } from '@/lib/occasions'
import { draftHasContent, useComposer } from './use-composer'
import { useDrafts } from './use-drafts'
import { useOwnerKey } from './use-owner-key'
import { usePendingToss } from './use-pending-toss'
import { SEAL_READY_NOTICE, usePremiumCheckout } from './use-premium-checkout'
import type { PaidOrder } from './use-premium-checkout'
import { useSendNote } from './use-send-note'
import { useSheetDecor } from './use-sheet-decor'
import { useShelf } from './use-shelf'

export type { ShareNote } from './use-send-note'

export type ShelfEntry =
  | { kind: 'draft'; key: string; date: string; draft: Draft }
  | { kind: 'note'; key: string; date: string; message: ShelfMessage }

export type CheckoutItem = { label: string; amount: string }

function displayName(draft: Draft): string {
  return draft.recipientName.trim() || 'a no-name'
}

function quoteLines(draft: Draft): {
  items: CheckoutItem[]
  totalNaira: number
} {
  const quote = quoteNote({
    design: draft.design,
    opensAt: draft.opensAt ?? null,
  })
  const occasionLabel = getOccasion(draft.design.occasion)?.label ?? 'occasion'
  const items: CheckoutItem[] = []
  if (quote.boxNaira > 0) {
    items.push({
      label: draft.design.occasion ? `${occasionLabel} box` : 'Time lock',
      amount: formatNaira(quote.boxNaira),
    })
  }
  if (quote.stampsNaira > 0) {
    items.push({
      label: 'Wax & foil stamps',
      amount: formatNaira(quote.stampsNaira),
    })
  }
  if (quote.photosNaira > 0) {
    items.push({
      label: `Photos (${draft.design.photos?.length ?? 0})`,
      amount: formatNaira(quote.photosNaira),
    })
  }
  return { items, totalNaira: quote.totalNaira }
}

/** Desk state: composer + drafts, sent shelf, send flow, toss/undo, share. */
export function useDesk() {
  const ownerKey = useOwnerKey()
  const drafts = useDrafts()
  const composer = useComposer(drafts)
  const shelf = useShelf(ownerKey)
  const toss = usePendingToss()
  const [paidOrder, setPaidOrder] = useState<PaidOrder | null>(null)
  const decor = useSheetDecor({
    draft: composer.draft,
    updateDesign: composer.updateDesign,
    updatePhotoData: composer.updatePhotoData,
  })

  const draftRef = useRef(composer.draft)
  draftRef.current = composer.draft
  const { removeDraft, saveDraft } = drafts
  const { resetSheet, replaceSheet } = composer

  const send = useSendNote({
    ownerKey,
    draft: composer.draft,
    resetSheet,
    onRemoveDraft: removeDraft,
  })
  const checkout = usePremiumCheckout({ ownerKey, onPaid: setPaidOrder })
  const { sealWithOrder } = send
  const { notify } = checkout

  // A paid seal is used as soon as the draft it was started for is on the desk.
  useEffect(() => {
    if (!paidOrder || !drafts.ready || !composer.hydrated || !ownerKey) return
    setPaidOrder(null)
    if (!sealWithOrder(paidOrder.reference, paidOrder.draftId)) {
      notify(SEAL_READY_NOTICE)
    }
  }, [
    paidOrder,
    drafts.ready,
    composer.hydrated,
    ownerKey,
    sealWithOrder,
    notify,
  ])

  // Seal & send: notes with paid extras ask for the total first, and the
  // draft is saved to IndexedDB before the browser leaves for Paystack.
  const handleSend = useCallback(async () => {
    const snapshot = draftRef.current
    if (!snapshot.recipientName.trim() || !snapshot.body.trim()) return
    const lockProblem = lockTimeProblem(snapshot.opensAt)
    if (lockProblem) {
      notify(lockProblem)
      return
    }
    const quote = quoteNote({
      design: snapshot.design,
      opensAt: snapshot.opensAt ?? null,
    })
    if (quote.totalKobo <= 0) {
      send.seal()
      return
    }
    writeActiveDraft(browserStorage(), snapshot)
    await saveDraft(snapshot)
    const bill = cloneDraft(snapshot)
    checkout.requestPayment(snapshot.id, {
      design: bill.design,
      ...(bill.opensAt ? { opensAt: bill.opensAt } : {}),
    })
  }, [saveDraft, checkout.requestPayment, send, notify])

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

  const shareMessage = useCallback(
    (message: ShelfMessage) => {
      send.setShareNote({
        recipientName: message.recipientName,
        senderName: message.senderName,
        body: message.body,
        design: message.design,
        opensAt: message.opensAt,
        createdAt: message.createdAt,
        token: message.token,
        path: `/g/${message.token}`,
      })
    },
    [send],
  )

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

  const lines = quoteLines(composer.draft)

  return {
    draft: composer.draft,
    updateField: composer.update,
    occasion: composer.draft.design.occasion ?? null,
    setOccasion: composer.setOccasion,
    opensAt: composer.draft.opensAt,
    setOpensAt: composer.setOpensAt,
    saveState: composer.saveState,
    decor,
    canSend,
    canToss: draftHasContent(composer.draft),
    priceLabel: lines.totalNaira > 0 ? formatNaira(lines.totalNaira) : null,
    checkoutItems: lines.items,
    checkoutTotal: formatNaira(lines.totalNaira),
    isSending: send.isSending || checkout.starting,
    sendError: send.sendError,
    send: () => {
      void handleSend()
    },
    handleSheetTossed,
    shelfEntries,
    shelfReady: drafts.ready && (!ownerKey || !shelf.isLoading),
    shelfError: shelf.isError,
    openDraft,
    tossDraft,
    shareMessage,
    tossNote,
    shareNote: send.shareNote,
    closeShare: send.closeShare,
    notice:
      checkout.notice ??
      (checkout.resuming ? 'Confirming your payment…' : null),
    clearNotice: checkout.clearNotice,
    checkoutOpen: checkout.sheetOpen,
    checkoutEmail: checkout.email,
    setCheckoutEmail: checkout.setEmail,
    pay: checkout.pay,
    closeCheckout: checkout.closeSheet,
    checkoutBusy: checkout.starting,
    checkoutError: checkout.error,
    occasionLabel:
      getOccasion(composer.draft.design.occasion)?.label ?? 'occasion',
    pending: toss.pending,
    undo: toss.undo,
    dismissUndo: toss.commitPending,
  }
}
