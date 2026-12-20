import { useCallback, useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { browserStorage } from '@/lib/checkout-state'
import {
  clearPendingSignIn,
  newPendingSecret,
  PENDING_SIGN_IN_TTL_MS,
  readPendingSignIn,
  writePendingSignIn,
} from '@/lib/sign-in-state'
import type { PendingSignIn } from '@/lib/sign-in-state'
import {
  deleteMyAccount,
  pollMagicLink,
  requestMagicLink,
  signOutSession,
} from '@/server/functions/auth'
import { useOwnerKey } from './use-owner-key'
import { useSession } from './use-session'

export const POLL_INTERVAL_MS = 2000

export type SignInPhase = 'form' | 'waiting' | 'account'

/**
 * Magic link sign-in for the desk: request a link, poll until the link is
 * opened (in this tab or another browser), then manage the account.
 */
export function useSignIn() {
  const ownerKey = useOwnerKey()
  const session = useSession()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<PendingSignIn | null>(null)
  const [busy, setBusy] = useState(false)

  // localStorage is only readable after mount, so SSR renders signed out.
  useEffect(() => {
    const storage = browserStorage()
    const stored = readPendingSignIn(storage)
    if (!stored) clearPendingSignIn(storage)
    setPending(stored)
  }, [])

  const refresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['session'] }),
      queryClient.invalidateQueries({ queryKey: ['shelf'] }),
    ])
  }, [queryClient])

  const request = useCallback(async () => {
    if (!ownerKey || !email.trim()) return
    setBusy(true)
    setError(null)
    try {
      const next: PendingSignIn = {
        secret: pending?.secret ?? newPendingSecret(),
        email: email.trim().toLowerCase(),
        createdAt: Date.now(),
      }
      await requestMagicLink({
        data: { email: next.email, pendingSecret: next.secret, ownerKey },
      })
      writePendingSignIn(browserStorage(), next)
      setPending(next)
      setEmail(next.email)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Couldn’t send the link. Try again.',
      )
    } finally {
      setBusy(false)
    }
  }, [email, ownerKey, pending])

  const cancelPending = useCallback(() => {
    clearPendingSignIn(browserStorage())
    setPending(null)
    setError(null)
  }, [])

  // Poll while the sheet is open and a link is pending: it may be opened in
  // another browser, and this tab finishes when it is.
  useEffect(() => {
    if (!open || !pending || !ownerKey) return
    let cancelled = false
    const check = async () => {
      if (Date.now() - pending.createdAt > PENDING_SIGN_IN_TTL_MS) {
        clearPendingSignIn(browserStorage())
        if (!cancelled) {
          setPending(null)
          setError('That link expired. Send a new one.')
        }
        return
      }
      try {
        const result = await pollMagicLink({
          data: { pendingSecret: pending.secret, ownerKey },
        })
        if (cancelled || !result) return
        clearPendingSignIn(browserStorage())
        setPending(null)
        await refresh()
      } catch {
        // Network hiccup: the next tick tries again.
      }
    }
    void check()
    const timer = setInterval(() => void check(), POLL_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [open, pending, ownerKey, refresh])

  const signOut = useCallback(async () => {
    setBusy(true)
    await signOutSession().catch(() => undefined)
    await refresh()
    setBusy(false)
    setOpen(false)
  }, [refresh])

  const removeAccount = useCallback(async () => {
    setBusy(true)
    await deleteMyAccount().catch(() => undefined)
    await refresh()
    setBusy(false)
    setOpen(false)
  }, [refresh])

  const phase: SignInPhase = session.data
    ? 'account'
    : pending
      ? 'waiting'
      : 'form'

  return {
    open,
    openSheet: () => setOpen(true),
    closeSheet: () => setOpen(false),
    email,
    setEmail,
    request,
    cancelPending,
    pending,
    phase,
    error,
    busy,
    session: session.data ?? null,
    signOut,
    removeAccount,
  }
}

export type SignIn = ReturnType<typeof useSignIn>
