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
import { orderStatus, startPremiumCheckout } from '@/server/functions/payments'

export type PaidOrder = { reference: string; draftId: string }
export type CheckoutBill = { design: GiftDesign; opensAt?: string }

export const NO_PAYMENT_NOTICE =
  'That payment didn’t go through. Your note is still here as a draft.'
export const CONFIRM_ERROR_NOTICE =
  'Couldn’t confirm your payment. Check your connection and reload — your note is still here.'
export const CONFIRM_WAITING_NOTICE =
  'Payment is still being confirmed. Your note is safe; seal it again in a moment.'
export const SEAL_READY_NOTICE =
  'Your payment is ready. Seal the note again to use it.'

/** How long the desk waits for the webhook before letting the payer retry. */
const CONFIRM_POLL_MS = 2500
const CONFIRM_POLL_TRIES = 12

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
      setError('Add an email so Bachs can send your receipt.')
      return
    }
    void start(pendingFor.draftId, pendingFor.bill, parsed.data)
  }, [email, pendingFor, start])

  // A payment started earlier (back from Bachs, or the app reopened) is read
  // from stored order state, polling briefly in case the webhook is late.
  useEffect(() => {
    const pending = readPendingCheckout(browserStorage())
    if (!pending) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    setPhase('resuming')

    const check = async (attempt: number) => {
      try {
        const result = await orderStatus({
          data: { reference: pending.reference },
        })
        if (cancelled) return
        if (result.status === 'paid' || result.status === 'consumed') {
          onPaidRef.current(pending)
          clearPendingCheckout(browserStorage())
          setPhase('idle')
          return
        }
        if (result.status === 'pending' && attempt < CONFIRM_POLL_TRIES) {
          timer = setTimeout(() => void check(attempt + 1), CONFIRM_POLL_MS)
          return
        }
        if (result.status === 'pending') {
          setNotice(CONFIRM_WAITING_NOTICE)
        } else {
          setNotice(NO_PAYMENT_NOTICE)
          clearPendingCheckout(browserStorage())
        }
        setPhase('idle')
      } catch {
        if (!cancelled) {
          setNotice(CONFIRM_ERROR_NOTICE)
          setPhase('idle')
        }
      }
    }

    void check(0)
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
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
