import { useState } from 'react'
import { Lock } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import {
  defaultLockTime,
  formatLockTime,
  lockTimeProblem,
  toDateTimeLocalValue,
} from '@/lib/lock-time'

export type LockUntilControlProps = {
  opensAt?: string
  onChange: (opensAt: string | undefined) => void
  disabled?: boolean
}

const PICKER_CLASS =
  'h-11 rounded-[10px] border-2 border-ink bg-background px-3 font-sans text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2'

/** "Opens right away" chip; opting in opens a small date-time picker. */
export function LockUntilControl({
  opensAt,
  onChange,
  disabled = false,
}: LockUntilControlProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(() => toDateTimeLocalValue(defaultLockTime()))
  const [problem, setProblem] = useState<string | null>(null)

  const apply = () => {
    const ms = Date.parse(draft)
    if (!Number.isFinite(ms)) {
      setProblem('Pick a date and time for the box to open.')
      return
    }
    const iso = new Date(ms).toISOString()
    const issue = lockTimeProblem(iso)
    if (issue) {
      setProblem(issue)
      return
    }
    onChange(iso)
    setProblem(null)
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[12px] border-2 border-ink bg-paper p-2 shadow-hard-xs">
        <label htmlFor="lock-until" className="sr-only">
          Opens on
        </label>
        <input
          id="lock-until"
          type="datetime-local"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className={PICKER_CLASS}
        />
        <ArcadeButton size="sm" variant="secondary" onClick={apply}>
          Set
        </ArcadeButton>
        <ArcadeButton size="sm" variant="outline" onClick={() => setEditing(false)}>
          Cancel
        </ArcadeButton>
        {problem ? (
          <p role="alert" className="w-full font-sans text-sm font-semibold text-ink">
            {problem}
          </p>
        ) : null}
      </div>
    )
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <ArcadeButton
        size="sm"
        variant={opensAt ? 'secondary' : 'outline'}
        disabled={disabled}
        onClick={() => setEditing(true)}
      >
        <Lock aria-hidden="true" />
        {opensAt ? `Opens ${formatLockTime(opensAt)}` : 'Opens right away'}
      </ArcadeButton>
      {opensAt ? (
        <ArcadeButton
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() => onChange(undefined)}
        >
          Open right away
        </ArcadeButton>
      ) : null}
    </div>
  )
}
