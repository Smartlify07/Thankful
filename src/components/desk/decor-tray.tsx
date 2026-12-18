import type { SheetDecor } from '@/hooks/use-sheet-decor'
import { PhotoTray } from './photo-tray'
import { StampTray } from './stamp-tray'

export type DecorTrayProps = {
  decor: SheetDecor
  disabled?: boolean
}

/** Craft tray under the sheet: stamps, photos and the active tool hint. */
export function DecorTray({ decor, disabled = false }: DecorTrayProps) {
  return (
    <div className="rounded-[14px] border-2 border-ink bg-paper p-4 text-ink shadow-hard-sm">
      <StampTray decor={decor} disabled={disabled} />
      <div className="my-3 border-t-2 border-dashed border-ink/20" />
      <PhotoTray decor={decor} disabled={disabled} />
      {decor.armedLabel ? (
        <p
          aria-live="polite"
          className="mt-3 rounded-[8px] border-2 border-ink bg-butter px-2.5 py-1.5 font-sans text-xs font-semibold text-ink"
        >
          Tap the paper to place your {decor.armedLabel.toLowerCase()} stamp —
          tap the stamp again to cancel.
        </p>
      ) : null}
      {decor.photoError ? (
        <p
          role="alert"
          className="mt-3 font-sans text-xs font-semibold text-destructive"
        >
          {decor.photoError}
        </p>
      ) : null}
    </div>
  )
}
