import { cn } from '@/lib/utils'

export type NoteStatus = 'draft' | 'sealed' | 'opened' | 'locked'

export type StatusPillProps = {
  status: NoteStatus
  /** Small die-cut dot before the label (default true). */
  dot?: boolean
  className?: string
}

const STATUS_STYLES: Record<
  NoteStatus,
  { label: string; pill: string; dot: string }
> = {
  draft: { label: 'Draft', pill: 'bg-paper text-ink', dot: 'bg-sky' },
  sealed: { label: 'Sealed', pill: 'bg-butter text-ink', dot: 'bg-coral' },
  opened: { label: 'Opened', pill: 'bg-mint text-ink', dot: 'bg-paper' },
  locked: { label: 'Locked', pill: 'bg-sky text-ink', dot: 'bg-paper' },
}

/** One shared pill for Draft / Sealed / Opened. */
export function StatusPill({
  status,
  dot = true,
  className,
}: StatusPillProps) {
  const style = STATUS_STYLES[status]
  return (
    <span
      data-status={status}
      className={cn(
        'inline-flex h-7 items-center gap-1.5 rounded-full border-2 border-ink px-3 font-sans text-xs font-semibold leading-none',
        style.pill,
        className,
      )}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={cn('size-2 rounded-full border border-ink', style.dot)}
        />
      ) : null}
      {style.label}
    </span>
  )
}
