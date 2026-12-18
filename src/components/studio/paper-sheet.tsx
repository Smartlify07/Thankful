import { useRef } from 'react'
import { PaperFooter } from '@/components/studio/paper-footer'
import { PaperSalutation } from '@/components/studio/paper-salutation'
import type { PaperSheetProps } from '@/components/studio/paper-sheet.types'
import { useAutoGrow } from '@/components/studio/use-auto-grow'
import { usePaperClick } from '@/hooks/use-paper-click'
import { cn } from '@/lib/utils'

/**
 * The composer: one sheet of ruled paper, no visible form fields. Tapping the
 * paper puts the caret at the end of the note — or places an armed stamp.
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
  tapeClassName,
  dressing,
  overlay,
  armed = false,
  onPaperPointClick,
  onEmptyPaperClick,
}: PaperSheetProps) {
  const faceRef = useRef<HTMLDivElement>(null)
  const { ref: bodyRef } = useAutoGrow<HTMLTextAreaElement>(body)
  const handleClick = usePaperClick({
    faceRef,
    bodyRef,
    armed,
    onPaperPointClick,
    onEmptyPaperClick,
  })

  return (
    <div data-slot="paper-sheet" className={cn('relative', className)}>
      <div
        ref={faceRef}
        data-paper-face
        onClick={handleClick}
        onPointerDown={
          armed
            ? (event) => {
                const target = event.target
                if (
                  target instanceof Element &&
                  target.closest('[data-decor-ui]')
                ) {
                  return
                }
                event.preventDefault()
              }
            : undefined
        }
        className={cn(
          'paper-ruled relative rotate-[0.7deg] rounded-[10px] border-2 border-ink px-6 pt-14 pb-7 shadow-hard sm:px-9 sm:pt-16',
          armed ? 'cursor-crosshair' : 'cursor-text',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-0 left-1/2 h-[26px] w-[108px] -translate-x-1/2 -translate-y-1/2 -rotate-2 rounded-[2px] border-2 border-ink bg-butter shadow-[2px_2px_0_0_var(--ink)]',
            tapeClassName,
          )}
        />
        <PaperSalutation
          recipientName={recipientName}
          onRecipientChange={onRecipientChange}
        />
        <textarea
          ref={bodyRef}
          aria-label="Your note"
          value={body}
          onChange={(event) => onBodyChange(event.target.value)}
          placeholder={bodyPlaceholder}
          maxLength={maxLength > 0 ? maxLength : undefined}
          rows={1}
          spellCheck
          className="mt-2 block min-h-[224px] w-full resize-none overflow-hidden border-0 bg-transparent p-0 font-sans text-[17px] leading-8 font-medium text-ink caret-cobalt outline-none selection:bg-butter selection:text-ink placeholder:text-muted-foreground/70"
        />
        <PaperFooter
          bodyLength={body.length}
          maxLength={maxLength}
          senderName={senderName}
          onSenderChange={onSenderChange}
        />
        {overlay}
      </div>
      {dressing}
    </div>
  )
}
