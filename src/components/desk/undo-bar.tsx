import { Undo2, X } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import type { PendingToss } from '@/hooks/use-pending-toss'

export type UndoBarProps = {
  pending: PendingToss | null
  onUndo: () => void
  onDismiss: () => void
}

/** Bottom toast after a toss: reverses within 8s, or commits on dismiss. */
export function UndoBar({ pending, onUndo, onDismiss }: UndoBarProps) {
  if (!pending) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-4">
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[14px] border-2 border-ink bg-ink px-4 py-3 text-paper shadow-hard-sm"
      >
        <p className="min-w-0 flex-1 truncate font-sans text-sm font-medium">
          {pending.label}
        </p>
        <ArcadeButton
          variant="secondary"
          size="sm"
          onClick={onUndo}
          className="shrink-0"
        >
          <Undo2 aria-hidden="true" />
          Undo
        </ArcadeButton>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss and delete now"
          className="inline-grid size-11 shrink-0 place-items-center rounded-[10px] text-paper transition-colors hover:bg-paper/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
    </div>
  )
}
