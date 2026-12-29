import { Stamp } from 'lucide-react'
import { StampArt } from '@/components/studio/stamp-art'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { SheetDecor } from '@/hooks/use-sheet-decor'
import { INK_STAMP_IDS, LUXE_STAMP_IDS, STAMP_LABELS } from '@/lib/stamps'
import {
  RAIL_BADGE,
  RAIL_CAPTION,
  RAIL_POPOVER,
  RAIL_TILE,
  RAIL_TRIGGER,
} from './insert-rail-styles'

type InsertStampMenuProps = {
  decor: SheetDecor
  disabled?: boolean
}

/** Stamp picker: ink marks first, the wax & foil keepsake set below. */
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
        <div role="group" aria-label="Ink stamps">
          <p className={RAIL_CAPTION}>Ink stamps</p>
          <div className="flex flex-wrap gap-2">
            {INK_STAMP_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-label={`${STAMP_LABELS[id]} ink stamp`}
                disabled={disabled || !decor.canStamp()}
                onClick={() => decor.placeStamp(id)}
                className={RAIL_TILE}
              >
                <StampArt stamp={id} className="size-8" />
              </button>
            ))}
          </div>
        </div>
        <div className="my-3 border-t-2 border-dashed border-ink/20" />
        <div role="group" aria-label="Wax and foil stamps">
          <p className={RAIL_CAPTION}>Wax &amp; foil</p>
          <div className="flex flex-wrap gap-2">
            {LUXE_STAMP_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-label={`${STAMP_LABELS[id]} stamp`}
                disabled={disabled || !decor.canStamp()}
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
