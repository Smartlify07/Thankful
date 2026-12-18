import type { MouseEvent, ReactNode } from 'react'
import { InlineTextField } from '@/components/studio/inline-text-field'
import { PaperSignature } from '@/components/studio/paper-signature'
import { useAutoGrow } from '@/components/studio/use-auto-grow'
import { formatCharBudget, getCharBudget } from '@/lib/studio/char-budget'
import { cn } from '@/lib/utils'

export type PaperSheetProps = {
  recipientName: string
  senderName: string
  body: string
  onRecipientChange: (value: string) => void
  onSenderChange: (value: string) => void
  onBodyChange: (value: string) => void
  maxLength?: number
  className?: string
  bodyPlaceholder?: string
  /** Kit preview: tape colour override + stickers tucked around the sheet. */
  tapeClassName?: string
  dressing?: ReactNode
}

/**
 * The composer: one sheet of ruled paper, no visible form fields.
 * Tapping anywhere on the paper focuses the note, caret at the end.
 */
export function PaperSheet({
  recipientName,
  senderName,
  body,
  onRecipientChange,
  onSenderChange,
  onBodyChange,
  maxLength = 2000,
  className,
  bodyPlaceholder = 'Write your thank-you here…',
  tapeClassName, dressing,
}: PaperSheetProps) {
  const { ref: bodyRef } = useAutoGrow<HTMLTextAreaElement>(body)
  const budget = getCharBudget(body.length, maxLength)

  const focusBody = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLTextAreaElement) return
    event.preventDefault()
    const node = bodyRef.current
    if (!node) return
    node.focus()
    const end = node.value.length
    node.setSelectionRange(end, end)
  }

  return (
    <div data-slot="paper-sheet" className={cn('relative', className)} onClick={focusBody}>
      <div className="paper-ruled relative rotate-[0.7deg] cursor-text rounded-[10px] border-2 border-ink px-6 pb-7 pt-14 shadow-hard sm:px-9 sm:pt-16">
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-1/2 top-0 h-[26px] w-[108px] -translate-x-1/2 -translate-y-1/2 -rotate-2 rounded-[2px] border-2 border-ink bg-butter shadow-[2px_2px_0_0_var(--ink)]',
            tapeClassName,
          )}
        />
        <div className="flex flex-wrap items-baseline font-display text-[1.55rem] font-extrabold leading-[1.3] tracking-[-0.035em] text-cobalt">
          <span aria-hidden="true">To&nbsp;</span>
          <InlineTextField
            value={recipientName}
            onChange={onRecipientChange}
            ariaLabel="Recipient name"
            placeholder="Name"
            maxLength={80}
            className="font-display font-extrabold tracking-[-0.035em] text-cobalt caret-cobalt placeholder:text-cobalt/40"
          />
          <span aria-hidden="true">,</span>
        </div>
        <textarea
          ref={bodyRef}
          aria-label="Your note"
          value={body}
          onChange={(event) => onBodyChange(event.target.value)}
          placeholder={bodyPlaceholder}
          maxLength={maxLength > 0 ? maxLength : undefined}
          rows={1}
          spellCheck
          className="mt-2 block min-h-[224px] w-full resize-none overflow-hidden border-0 bg-transparent p-0 font-sans text-[17px] font-medium leading-8 text-ink caret-cobalt outline-none selection:bg-butter selection:text-ink placeholder:text-muted-foreground/70"
        />
        <div className="mt-5 flex items-end justify-between gap-4">
          {budget.visible ? (
            <p aria-live="polite" className="pb-1.5 font-sans text-xs font-medium text-muted-foreground">
              {formatCharBudget(budget)}
            </p>
          ) : (
            <span aria-hidden="true" />
          )}
          <PaperSignature value={senderName} onChange={onSenderChange} />
        </div>
      </div>
      {dressing}
    </div>
  )
}
