import { useRef, useState } from 'react'
import { CrumpleSheet } from '@/components/studio/crumple-sheet'
import { PaperSheet } from '@/components/studio/paper-sheet'
import { ComposerActions } from './composer-actions'

export type ComposerPanelProps = {
  recipientName: string
  senderName: string
  body: string
  onRecipientChange: (value: string) => void
  onSenderChange: (value: string) => void
  onBodyChange: (value: string) => void
  canSend: boolean
  canToss: boolean
  isSending: boolean
  sendError: string | null
  onSend: () => void
  onTossed: () => void
}

/** The paper sheet + Seal & send / Toss controls + bin. */
export function ComposerPanel({
  recipientName,
  senderName,
  body,
  onRecipientChange,
  onSenderChange,
  onBodyChange,
  canSend,
  canToss,
  isSending,
  sendError,
  onSend,
  onTossed,
}: ComposerPanelProps) {
  const [tossing, setTossing] = useState(false)
  const [binHits, setBinHits] = useState(0)
  const paperRef = useRef<HTMLDivElement>(null)
  const binRef = useRef<HTMLDivElement>(null)

  const handleTossed = () => {
    setTossing(false)
    setBinHits((count) => count + 1)
    onTossed()
  }

  return (
    <section aria-label="Write your thank-you note">
      <div
        ref={paperRef}
        className={tossing ? 'opacity-0' : 'transition-opacity duration-150'}
      >
        <PaperSheet
          recipientName={recipientName}
          senderName={senderName}
          body={body}
          onRecipientChange={onRecipientChange}
          onSenderChange={onSenderChange}
          onBodyChange={onBodyChange}
          maxLength={2000}
        />
      </div>

      <ComposerActions
        binRef={binRef}
        binHits={binHits}
        canSend={canSend}
        canToss={canToss}
        isSending={isSending}
        tossing={tossing}
        sendError={sendError}
        onSend={onSend}
        onToss={() => {
          if (canToss && !isSending) setTossing(true)
        }}
      />

      <CrumpleSheet
        active={tossing}
        sourceRef={paperRef}
        targetRef={binRef}
        onDone={handleTossed}
      />
    </section>
  )
}
