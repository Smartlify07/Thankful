import { Sticker } from '@/components/studio/sticker'
import type { ComposerSaveState } from '@/hooks/use-composer'
import { cn } from '@/lib/utils'

export type DeskHeaderProps = {
  saveState: ComposerSaveState
}

const SAVE_COPY: Record<ComposerSaveState, string> = {
  idle: 'A fresh sheet',
  saving: 'Saving…',
  saved: 'Saved on this device',
}

/** Wordmark + paper sheet save indicator. */
export function DeskHeader({ saveState }: DeskHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Sticker name="gift" color="butter" size={48} rotation={-8} />
        <div>
          <h1 className="font-display text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-paper sm:text-[2.4rem]">
            Thankful
          </h1>
          <p className="mt-1.5 font-sans text-sm font-medium text-paper/85">
            Write it on paper. Send it as a gift.
          </p>
        </div>
      </div>
      <p
        aria-live="polite"
        className="flex items-center gap-2 rounded-full border-2 border-ink bg-paper px-3.5 py-1.5 font-sans text-xs font-semibold text-ink shadow-hard-xs"
      >
        <span
          aria-hidden="true"
          className={cn(
            'size-2 rounded-full border border-ink',
            saveState === 'saving'
              ? 'bg-butter'
              : saveState === 'saved'
                ? 'bg-mint'
                : 'bg-sky',
          )}
        />
        {SAVE_COPY[saveState]}
      </p>
    </header>
  )
}
