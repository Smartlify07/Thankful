import { Sticker } from '@/components/studio/sticker'
import type { ShelfEntry } from '@/hooks/use-desk'
import type { ShelfMessage } from '@/lib/contracts'
import type { Draft } from '@/lib/draft-schema'
import { ShelfEntryCard } from './shelf-entry-card'

export type ShelfPanelProps = {
  entries: ShelfEntry[]
  ready: boolean
  error: boolean
  onOpenDraft: (draft: Draft) => void
  onTossDraft: (draft: Draft) => void
  onShareNote: (message: ShelfMessage) => void
  onTossNote: (message: ShelfMessage) => void
}

/** Paper panel listing drafts (local) and sent notes with opened status. */
export function ShelfPanel({
  entries,
  ready,
  error,
  onOpenDraft,
  onTossDraft,
  onShareNote,
  onTossNote,
}: ShelfPanelProps) {
  return (
    <aside
      aria-label="Your shelf"
      className="self-start rounded-[16px] border-2 border-ink bg-paper p-5 text-ink shadow-hard sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em]">
          Your shelf
        </h2>
        {entries.length > 0 ? (
          <span className="rounded-full border-2 border-ink bg-butter px-2.5 py-0.5 font-sans text-xs font-semibold">
            {entries.length} {entries.length === 1 ? 'note' : 'notes'}
          </span>
        ) : null}
      </div>
      <p className="mt-2 font-sans text-sm leading-relaxed text-muted-foreground">
        Drafts live on this device. Sent notes show when they&rsquo;ve been
        opened.
      </p>

      <div className="mt-5">
        {!ready ? (
          <p className="font-sans text-sm font-medium text-muted-foreground">
            Fetching your shelf…
          </p>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-[12px] border-2 border-dashed border-ink/35 px-4 py-7 text-center">
            <Sticker name="heart" color="coral" size={40} rotation={-6} />
            <p className="font-display text-lg font-extrabold tracking-[-0.02em]">
              Nothing here yet.
            </p>
            <p className="max-w-[24ch] font-sans text-sm font-medium leading-relaxed text-muted-foreground">
              Write on the paper — drafts land here on their own.
            </p>
          </div>
        ) : (
          <ul className="grid gap-3">
            {entries.map((entry) => (
              <li key={entry.key}>
                <ShelfEntryCard
                  entry={entry}
                  onOpenDraft={onOpenDraft}
                  onTossDraft={onTossDraft}
                  onShareNote={onShareNote}
                  onTossNote={onTossNote}
                />
              </li>
            ))}
          </ul>
        )}
        {error ? (
          <p className="mt-4 font-sans text-sm font-medium text-muted-foreground">
            Couldn&rsquo;t reach your sent notes right now — drafts still work
            offline.
          </p>
        ) : null}
      </div>
    </aside>
  )
}
