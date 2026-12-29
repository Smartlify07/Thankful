import type { SheetDecor } from '@/hooks/use-sheet-decor'
import { InsertPhotoMenu } from './insert-photo-menu'
import { InsertStampMenu } from './insert-stamp-menu'

type InsertRailProps = {
  decor: SheetDecor
  disabled?: boolean
}

/**
 * Stays at the top of the sheet while the paper scrolls, so stamps and photos
 * are always one tap away while writing.
 */
export function InsertRail({ decor, disabled = false }: InsertRailProps) {
  return (
    <div className="sticky top-3 z-30 mb-3 flex justify-end">
      <div
        role="group"
        aria-label="Insert stamps and photos"
        className="flex items-center gap-1.5 rounded-[12px] border-2 border-ink bg-paper p-1.5 shadow-hard-sm"
      >
        <InsertStampMenu decor={decor} disabled={disabled} />
        <InsertPhotoMenu decor={decor} disabled={disabled} />
      </div>
    </div>
  )
}
