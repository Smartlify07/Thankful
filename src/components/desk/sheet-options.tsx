import { DecorTray } from '@/components/desk/decor-tray'
import { OccasionTray } from '@/components/desk/occasion-tray'
import type { SheetDecor } from '@/hooks/use-sheet-decor'
import type { OccasionId } from '@/lib/occasions'
import { LockUntilControl } from './lock-until-control'

export type SheetOptionsProps = {
  occasion: OccasionId | null
  onOccasionChange: (id: OccasionId | null) => void
  decor: SheetDecor
  opensAt?: string
  onOpensAtChange: (opensAt: string | undefined) => void
  disabled?: boolean
  /** Status line for payment progress (confirming, seal ready, not paid). */
  notice?: string | null
}

/** Everything under the sheet that is not the note itself: craft trays, box and payment status. */
export function SheetOptions({
  occasion,
  onOccasionChange,
  decor,
  opensAt,
  onOpensAtChange,
  disabled = false,
  notice = null,
}: SheetOptionsProps) {
  return (
    <div className="mt-7 space-y-4">
      <DecorTray decor={decor} disabled={disabled} />
      <OccasionTray
        value={occasion}
        onChange={onOccasionChange}
        disabled={disabled}
      />
      {occasion ? (
        <LockUntilControl
          opensAt={opensAt}
          onChange={onOpensAtChange}
          disabled={disabled}
        />
      ) : null}
      {notice ? (
        <p
          role="status"
          className="mt-4 inline-block rounded-[10px] border-2 border-ink bg-paper px-3 py-2 font-sans text-sm font-semibold text-ink shadow-hard-xs"
        >
          {notice}
        </p>
      ) : null}
    </div>
  )
}
