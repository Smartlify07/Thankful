import { Stamp } from 'lucide-react'
import { StampArt } from '@/components/studio/stamp-art'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { SheetDecor } from '@/hooks/use-sheet-decor'
import { formatNaira, PAID_STAMP_PRICE_NAIRA } from '@/lib/occasions'
import {
  INK_STAMP_IDS,
  LUXE_STAMP_IDS,
  MAX_FREE_STAMPS,
  STAMP_LABELS,
} from '@/lib/stamps'
import {
  RAIL_BADGE,
  RAIL_CAPTION,
  RAIL_POPOVER,
  RAIL_PRICE,
  RAIL_TILE,
  RAIL_TRIGGER,
} from './insert-rail-styles'

type InsertStampMenuProps = {
  decor: SheetDecor
  disabled?: boolean
}

/** Stamp picker: free ink first, the wax & foil set below with its price. */
export function InsertStampMenu({
  decor,
  disabled = false,
}: InsertStampMenuProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Insert stamp"
          disabled={disabled}
          className={RAIL_TRIGGER}
        >
          <Stamp aria-hidden="true" />
          {decor.stamps.length > 0 ? (
            <span aria-hidden="true" className={RAIL_BADGE}>
              {decor.stamps.length}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className={RAIL_POPOVER}>
        <div role="group" aria-label="Free ink stamps, up to 3">
          <p className={RAIL_CAPTION}>
            Ink stamps · free, {decor.inkCount}/{MAX_FREE_STAMPS} used
          </p>
          <div className="flex flex-wrap gap-2">
            {INK_STAMP_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-label={`${STAMP_LABELS[id]} ink stamp`}
                disabled={disabled || !decor.canStamp(id)}
                onClick={() => decor.placeStamp(id)}
                className={RAIL_TILE}
              >
                <StampArt stamp={id} className="size-8" />
              </button>
            ))}
          </div>
        </div>
        <div className="my-3 border-t-2 border-dashed border-ink/20" />
        <div
          role="group"
          aria-label={`Wax and foil stamps, ${formatNaira(PAID_STAMP_PRICE_NAIRA)} at seal`}
        >
          <p className={RAIL_CAPTION}>
            Wax &amp; foil{' '}
            <span className={RAIL_PRICE}>
              · {formatNaira(PAID_STAMP_PRICE_NAIRA)} at seal
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            {LUXE_STAMP_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-label={`${STAMP_LABELS[id]}, paid stamp`}
                disabled={disabled || !decor.canStamp(id)}
                onClick={() => decor.placeStamp(id)}
                className={RAIL_TILE}
              >
                <StampArt stamp={id} className="size-8" />
              </button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
