import { BookOpen, Share2, Trash2 } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import { OccasionTag } from '@/components/studio/occasion-tag'
import { StatusPill } from '@/components/studio/status-pill'
import type { NoteStatus } from '@/components/studio/status-pill'
import type { ShelfEntry } from '@/hooks/use-desk'
import type { ShelfMessage } from '@/lib/contracts'
import type { Draft } from '@/lib/draft-schema'
import { excerpt, formatShortDate } from '@/lib/format'
import { isLockedUntil } from '@/lib/lock-time'

export type ShelfEntryCardProps = {
  entry: ShelfEntry
  onOpenDraft: (draft: Draft) => void
  onTossDraft: (draft: Draft) => void
  onShareNote: (message: ShelfMessage) => void
  onTossNote: (message: ShelfMessage) => void
}

/** One card on the shelf: a saved draft or a sent note with its status. */
export function ShelfEntryCard({
  entry,
  onOpenDraft,
  onTossDraft,
  onShareNote,
  onTossNote,
}: ShelfEntryCardProps) {
  const isDraft = entry.kind === 'draft'
  const recipientName = isDraft
    ? entry.draft.recipientName.trim()
    : entry.message.recipientName
  const body = isDraft ? entry.draft.body : entry.message.body
  const status: NoteStatus = isDraft
    ? 'draft'
    : entry.message.firstOpenedAt
      ? 'opened'
      : isLockedUntil(entry.message.opensAt)
        ? 'locked'
        : 'sealed'

  return (
    <article className="rounded-[12px] border-2 border-ink bg-background p-4 shadow-hard-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusPill status={status} />
          {isDraft ? null : (
            <OccasionTag occasion={entry.message.design.occasion} />
          )}
        </div>
        <span className="shrink-0 font-sans text-xs font-medium text-muted-foreground">
          {formatShortDate(entry.date)}
        </span>
      </div>
      <h3 className="mt-2.5 font-display text-lg font-extrabold leading-tight tracking-[-0.02em]">
        {recipientName ? `To ${recipientName}` : 'An unnamed sheet'}
      </h3>
      <p className="mt-1 line-clamp-2 font-sans text-sm font-medium leading-relaxed text-ink/75">
        {body.trim() ? excerpt(body, 120) : 'Nothing written yet — open it to keep going.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {isDraft ? (
          <ArcadeButton
            size="sm"
            variant="secondary"
            onClick={() => onOpenDraft(entry.draft)}
          >
            <BookOpen aria-hidden="true" />
            Open
          </ArcadeButton>
        ) : (
          <ArcadeButton
            size="sm"
            variant="secondary"
            onClick={() => onShareNote(entry.message)}
          >
            <Share2 aria-hidden="true" />
            Share
          </ArcadeButton>
        )}
        <ArcadeButton
          size="sm"
          variant="outline"
          onClick={() =>
            isDraft ? onTossDraft(entry.draft) : onTossNote(entry.message)
          }
        >
          <Trash2 aria-hidden="true" />
          Toss
        </ArcadeButton>
      </div>
    </article>
  )
}
