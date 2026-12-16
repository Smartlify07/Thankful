import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

const EXIT_MS = 160

interface PwaToastShellProps {
  open: boolean
  children: ReactNode
}

/**
 * Fixed bottom-centre (mobile) / bottom-right (desktop) toast host with a
 * bounce on enter and a quick fade on exit. Plain CSS transitions only, so it
 * respects prefers-reduced-motion without a motion library.
 */
export function PwaToastShell({ open, children }: PwaToastShellProps) {
  const [rendered, setRendered] = useState(open)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (open) {
      setRendered(true)
      const frame = requestAnimationFrame(() => setShown(true))
      return () => cancelAnimationFrame(frame)
    }
    setShown(false)
    const timeout = window.setTimeout(() => setRendered(false), EXIT_MS)
    return () => window.clearTimeout(timeout)
  }, [open])

  if (!rendered) return null

  return (
    <div
      role="status"
      aria-live="polite"
      data-state={shown ? 'open' : 'closed'}
      className={cn(
        'fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-[70] flex justify-center sm:inset-x-auto sm:right-6 sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] sm:justify-end',
        'transition-[translate,opacity,scale] motion-reduce:transition-none',
        shown
          ? 'translate-y-0 scale-100 opacity-100 duration-200 ease-[var(--ease-bounce)]'
          : 'translate-y-3 scale-95 opacity-0 duration-150 ease-in',
      )}
    >
      {children}
    </div>
  )
}
