import { useCallback, useEffect, useRef, useState } from 'react'

export const UNDO_WINDOW_MS = 8000

export type PendingToss = {
  kind: 'draft' | 'note'
  id: string
  label: string
  commit: () => void | Promise<void>
  undo: () => void
}

/** One-slot undo queue: a toss stays reversible for 8s, then commits. */
export function usePendingToss(windowMs = UNDO_WINDOW_MS) {
  const [pending, setPending] = useState<PendingToss | null>(null)
  const pendingRef = useRef<PendingToss | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
  }

  const commitPending = useCallback(async () => {
    clearTimer()
    const current = pendingRef.current
    pendingRef.current = null
    setPending(null)
    if (!current) return
    try {
      await current.commit()
    } catch {
      // The shelf refetches next time; nothing else to undo here.
    }
  }, [])

  const schedule = useCallback(
    (next: PendingToss) => {
      clearTimer()
      const previous = pendingRef.current
      if (previous) void previous.commit()
      pendingRef.current = next
      setPending(next)
      timerRef.current = setTimeout(() => {
        void commitPending()
      }, windowMs)
    },
    [commitPending, windowMs],
  )

  const undo = useCallback(() => {
    clearTimer()
    const current = pendingRef.current
    pendingRef.current = null
    setPending(null)
    current?.undo()
  }, [])

  useEffect(() => {
    return () => clearTimer()
  }, [])

  return { pending, schedule, undo, commitPending }
}
