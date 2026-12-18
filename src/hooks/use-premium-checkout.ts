import { useCallback, useEffect, useRef, useState } from 'react'
import type { GiftDesign } from '@/lib/contracts'
import { startCheckoutInputSchema } from '@/lib/contracts'
import {
  browserStorage,
  clearPendingCheckout,
  readCheckoutEmail,
  readPendingCheckout,
  writeCheckoutEmail,
  writePendingCheckout,
} from '@/lib/checkout-state'
import { confirmOrder, startPremiumCheckout } from '@/server/functions/payments'

export type PaidOrder = { reference: string; draftId: string }
export type CheckoutBill = { design: GiftDesign; opensAt?: string }

export const NO_PAYMENT_NOTICE =
  'That payment didn’t go through. Your note is still here as a draft.'
export const CONFIRM_ERROR_NOTICE =
  'Couldn’t confirm your payment. Check your connection and reload — your note is still here.'
export const SEAL_READY_NOTICE =
  'Your payment is ready. Seal the note again to use it.'

type Phase = 'idle' | 'starting' | 'resuming'
type PendingFor = { draftId: string; bill: CheckoutBill }

/** Starts a payment covering the note's extras and resumes it on return. */
export function usePremiumCheckout(args: {
  ownerKey: string | null
  onPaid: (order: PaidOrder) => void
}) {
  const { ownerKey } = args
  const onPaidRef = useRef(args.onPaid)
  onPaidRef.current = args.onPaid

  const [pendingFor, setPendingFor] = useState<PendingFor | null>(null)
  const [email, setEmail] = useState(() => readCheckoutEmail(browserStorage()))
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const start = useCallback(
    async (draftId: string, bill: CheckoutBill, payerEmail: string) => {
      if (!ownerKey) return
      setPhase('starting')
      setError(null)
      try {
        const result = await startPremiumCheckout({
          data: {
            ownerKey,
            email: payerEmail,
            design: bill.design,
            ...(bill.opensAt ? { opensAt: bill.opensAt } : {}),
          },
        })
        writeCheckoutEmail(browserStorage(), payerEmail)
        setPendingFor(null)
        if (result.authorizationUrl) {
          writePendingCheckout(browserStorage(), {
            reference: result.reference,
            draftId,
            createdAt: Date.now(),
          })
          window.location.assign(result.authorizationUrl)
          return
        }
        clearPendingCheckout(browserStorage())
        onPaidRef.current({ reference: result.reference, draftId })
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Couldn’t start the payment. Try again.',
        )
      } finally {
        setPhase('idle')
      }
    },
    [ownerKey],
  )

  const requestPayment = useCallback(
    (draftId: string, bill: CheckoutBill) => {
      setError(null)
      if (email) void start(draftId, bill, email)
      else setPendingFor({ draftId, bill })
    },
    [email, start],
  )

  const pay = useCallback(() => {
    if (!pendingFor) return
    const parsed = startCheckoutInputSchema.shape.email.safeParse(email.trim())
    if (!parsed.success) {
      setError('Add an email so Paystack can send your receipt.')
      return
    }
    void start(pendingFor.draftId, pendingFor.bill, parsed.data)
  }, [email, pendingFor, start])

  // A payment started earlier (back from Paystack, or the app reopened) is
  // confirmed once on mount; a paid seal is handed to the desk.
  useEffect(() => {
    const pending = readPendingCheckout(browserStorage())
    if (!pending) return
    let cancelled = false
    setPhase('resuming')
    confirmOrder({ data: { reference: pending.reference } })
      .then((result) => {
        if (cancelled) return
        if (result.status === 'paid') onPaidRef.current(pending)
        else if (result.status !== 'pending') setNotice(NO_PAYMENT_NOTICE)
        if (result.status !== 'pending') clearPendingCheckout(browserStorage())
      })
      .catch(() => {
        if (!cancelled) setNotice(CONFIRM_ERROR_NOTICE)
      })
      .finally(() => {
        if (!cancelled) setPhase('idle')
      })
    return () => {
      cancelled = true
    }
  }, [])

  return {
    sheetOpen: pendingFor !== null,
    email,
    setEmail,
    requestPayment,
    pay,
    closeSheet: () => setPendingFor(null),
    starting: phase === 'starting',
    resuming: phase === 'resuming',
    error,
    notice,
    notify: setNotice,
    clearNotice: () => setNotice(null),
  }
}
