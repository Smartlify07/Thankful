import { Check, X } from 'lucide-react'
import { PwaToastShell } from './pwa-toast-shell'

interface PwaOfflineToastProps {
  open: boolean
  onDismiss: () => void
}

export function PwaOfflineToast({ open, onDismiss }: PwaOfflineToastProps) {
  return (
    <PwaToastShell open={open}>
      <div className="flex items-center gap-3 rounded-xl border-2 border-ink bg-ink py-2 pr-2 pl-4 text-paper shadow-hard-sm">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-mint text-ink"
        >
          <Check className="size-4" strokeWidth={3} />
        </span>
        <p className="text-sm font-semibold">Saved for offline</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss offline notice"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-paper/80 outline-none transition-colors hover:bg-paper/10 hover:text-paper focus-visible:ring-2 focus-visible:ring-butter"
        >
          <X className="size-5" strokeWidth={2.5} aria-hidden="true" />
        </button>
      </div>
    </PwaToastShell>
  )
}
