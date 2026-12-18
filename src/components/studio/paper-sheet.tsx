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
          'paper-face paper-ruled',
          armed ? 'cursor-crosshair' : 'cursor-text',
        )}
      >
        <span aria-hidden="true" className={cn('paper-tape', tapeClassName)} />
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
          className="paper-body"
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
