import type { SheetDecor } from '@/hooks/use-sheet-decor'
import { formatNaira, PAID_STAMP_PRICE_NAIRA } from '@/lib/occasions'
import {
  INK_STAMP_IDS,
  LUXE_STAMP_IDS,
  MAX_FREE_STAMPS,
  STAMP_LABELS,
} from '@/lib/stamps'
import { cn } from '@/lib/utils'
import { StampArt } from '@/components/studio/stamp-art'

const TILE =
  'grid size-12 place-items-center rounded-[10px] border-2 border-ink bg-paper text-ink shadow-hard-xs transition-[translate,box-shadow,background-color] duration-150 ease-out hover:-translate-x-px hover:-translate-y-px focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-cobalt/70 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_var(--ink)] disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none'

const CAPTION = 'mb-1.5 font-sans text-xs font-semibold text-muted-foreground'

export function StampTray({
  decor,
  disabled = false,
}: {
  decor: SheetDecor
  disabled?: boolean
}) {
  const inkFull = decor.inkCount >= MAX_FREE_STAMPS
  return (
    <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
      <div role="group" aria-label="Free ink stamps, up to 3">
        <p className={CAPTION}>
          Ink stamps · free, {decor.inkCount}/{MAX_FREE_STAMPS} used
        </p>
        <div className="flex flex-wrap gap-2">
          {INK_STAMP_IDS.map((id) => {
            const armed = decor.armedStamp === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={armed}
                aria-label={`${STAMP_LABELS[id]} ink stamp`}
                disabled={disabled || (inkFull && !armed)}
                onClick={() => decor.armStamp(id)}
                className={cn(TILE, armed && 'bg-butter shadow-hard-sm')}
              >
                <StampArt stamp={id} className="size-9" />
              </button>
            )
          })}
        </div>
      </div>
      <div
        role="group"
        aria-label={`Wax and foil stamps, ${formatNaira(PAID_STAMP_PRICE_NAIRA)} for this note`}
      >
        <p className={CAPTION}>
          Wax &amp; foil{' '}
          <span className="font-mono text-[10px] font-medium tracking-[0.14em] uppercase">
            · {formatNaira(PAID_STAMP_PRICE_NAIRA)} this note
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          {LUXE_STAMP_IDS.map((id) => {
            const armed = decor.armedStamp === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={armed}
                aria-label={`${STAMP_LABELS[id]}, paid stamp`}
                disabled={disabled}
                onClick={() => decor.armStamp(id)}
                className={cn(TILE, armed && 'bg-butter shadow-hard-sm')}
              >
                <StampArt stamp={id} className="size-9" />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
