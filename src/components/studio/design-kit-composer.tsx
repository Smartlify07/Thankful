import { useRef, useState } from 'react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import { Bin } from '@/components/studio/bin'
import { CrumpleSheet } from '@/components/studio/crumple-sheet'
import { PaperSheet } from '@/components/studio/paper-sheet'

const INITIAL_NOTE = {
  recipientName: 'Ada',
  senderName: 'Obinna',
  body: 'Thank you for being the friend who always remembers the small things. This year would have felt heavier without you in it.',
}

/** Live composer demo: real typing, plus a toss-to-bin crumple preview. */
export function DesignKitComposer() {
  const [recipientName, setRecipientName] = useState(INITIAL_NOTE.recipientName)
  const [senderName, setSenderName] = useState(INITIAL_NOTE.senderName)
  const [body, setBody] = useState(INITIAL_NOTE.body)
  const [tossing, setTossing] = useState(false)
  const [tossCount, setTossCount] = useState(0)
  const paperRef = useRef<HTMLDivElement>(null)
  const binRef = useRef<HTMLDivElement>(null)

  const handleToss = () => {
    if (!tossing) setTossing(true)
  }

  const handleTossed = () => {
    setTossing(false)
    setTossCount((count) => count + 1)
  }

  return (
    <section aria-label="Paper sheet composer">
      <div
        ref={paperRef}
        className={tossing ? 'opacity-0' : 'transition-opacity duration-150'}
      >
        <PaperSheet
          recipientName={recipientName}
          senderName={senderName}
          body={body}
          onRecipientChange={setRecipientName}
          onSenderChange={setSenderName}
          onBodyChange={setBody}
        />
      </div>
      <div className="mt-9 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xs">
          <p className="font-sans text-sm font-medium leading-relaxed text-paper/85">
            Click anywhere on the paper and type. No fields, no steps — just
            ink.
          </p>
          <ArcadeButton
            variant="destructive"
            className="mt-4"
            onClick={handleToss}
            disabled={tossing}
          >
            Toss a sheet
          </ArcadeButton>
        </div>
        <div ref={binRef} className="w-28 shrink-0 sm:w-32">
          <Bin hit={tossCount} />
        </div>
      </div>
      <CrumpleSheet
        active={tossing}
        sourceRef={paperRef}
        targetRef={binRef}
        onDone={handleTossed}
      />
    </section>
  )
}
