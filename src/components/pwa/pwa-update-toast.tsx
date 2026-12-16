import { RefreshCw, X } from 'lucide-react'
import { PwaToastShell } from './pwa-toast-shell'

interface PwaUpdateToastProps {
  open: boolean
  onReload: () => void
  onDismiss: () => void
}

const iconButton =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-paper/80 outline-none transition-colors hover:bg-paper/10 hover:text-paper focus-visible:ring-2 focus-visible:ring-butter'

export function PwaUpdateToast({
  open,
  onReload,
  onDismiss,
}: PwaUpdateToastProps) {
  return (
    <PwaToastShell open={open}>
      <div className="flex max-w-sm flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border-2 border-ink bg-ink py-2 pr-2 pl-4 text-paper shadow-hard-sm">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-butter text-ink"
          >
            <RefreshCw className="size-4" strokeWidth={2.5} />
          </span>
          <p className="text-sm font-semibold">A fresh sheet is ready.</p>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={onReload}
            className="press-hard inline-flex min-h-11 items-center rounded-xl border-2 border-ink bg-cobalt px-4 text-sm font-semibold text-paper outline-none focus-visible:ring-2 focus-visible:ring-butter focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Reload
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss update notice"
            className={iconButton}
          >
            <X className="size-5" strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </PwaToastShell>
  )
}
