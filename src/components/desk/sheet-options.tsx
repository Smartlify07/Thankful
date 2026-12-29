import { OccasionTray } from '@/components/desk/occasion-tray'
import type { OccasionId } from '@/lib/occasions'
import { LockUntilControl } from './lock-until-control'

export type SheetOptionsProps = {
  occasion: OccasionId | null
  onOccasionChange: (id: OccasionId | null) => void
  opensAt?: string
  onOpensAtChange: (opensAt: string | undefined) => void
  disabled?: boolean
  /** Status line when the sheet cannot be sent yet (for example a bad lock time). */
  notice?: string | null
}

/** Everything under the sheet that is not the note itself: box, lock and status. */
export function SheetOptions({
  occasion,
  onOccasionChange,
  opensAt,
  onOpensAtChange,
  disabled = false,
  notice = null,
}: SheetOptionsProps) {
  return (
    <div className="mt-7 space-y-4">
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
