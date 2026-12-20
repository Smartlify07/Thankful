import type { SheetDecor } from '@/hooks/use-sheet-decor'
import { InsertPhotoMenu } from './insert-photo-menu'
import { InsertStampMenu } from './insert-stamp-menu'
import { RAIL_PRICE } from './insert-rail-styles'

type InsertRailProps = {
  decor: SheetDecor
  disabled?: boolean
  /** The note's paid-extras total, e.g. "₦200". */
  priceLabel?: string | null
}

/**
 * Stays at the top of the sheet while the paper scrolls, so stamps and photos
 * are always one tap away while writing.
 */
export function InsertRail({
  decor,
  disabled = false,
  priceLabel = null,
}: InsertRailProps) {
  return (
    <div className="sticky top-3 z-30 mb-3 flex justify-end">
      <div
        role="group"
        aria-label="Insert stamps and photos"
        className="flex items-center gap-1.5 rounded-[12px] border-2 border-ink bg-paper p-1.5 shadow-hard-sm"
      >
        <InsertStampMenu decor={decor} disabled={disabled} />
        <InsertPhotoMenu decor={decor} disabled={disabled} />
        {priceLabel ? (
          <span
            className={`${RAIL_PRICE} rounded-[7px] border-2 border-ink bg-butter px-2 py-1`}
          >
            {priceLabel} at seal
          </span>
        ) : null}
      </div>
    </div>
  )
}
