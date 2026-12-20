import { SheetDecorLayer } from '@/components/studio/sheet-decor-layer'
import { SheetDressing } from '@/components/studio/sheet-dressing'
import { CrumpleSheet } from '@/components/studio/crumple-sheet'
import { PaperSheet } from '@/components/studio/paper-sheet'
import { useCrumpleToss } from '@/hooks/use-crumple-toss'
import { getOccasion } from '@/lib/occasions'
import { ComposerActions } from './composer-actions'
import type { ComposerPanelProps } from './composer-panel.types'
import { InsertRail } from './insert-rail'
import { PhotoBar } from './photo-bar'

export type { ComposerPanelProps } from './composer-panel.types'

/** The paper sheet + Seal & send / Toss controls + bin. */
export function ComposerPanel({
  recipientName,
  senderName,
  body,
  occasion,
  decor,
  onRecipientChange,
  onSenderChange,
  onBodyChange,
  canSend,
  canToss,
  isSending,
  sendError,
  priceLabel = null,
  onSend,
  onTossed,
  options,
}: ComposerPanelProps) {
  const crumple = useCrumpleToss(onTossed)
  const kit = getOccasion(occasion)

  return (
    <section aria-label="Write your thank-you note">
      <InsertRail
        decor={decor}
        disabled={isSending || crumple.tossing}
        priceLabel={priceLabel}
      />
      <div
        ref={crumple.paperRef}
        className={
          crumple.tossing ? 'opacity-0' : 'transition-opacity duration-150'
        }
      >
        <PaperSheet
          recipientName={recipientName}
          senderName={senderName}
          body={body}
          onRecipientChange={onRecipientChange}
          onSenderChange={onSenderChange}
          onBodyChange={onBodyChange}
          maxLength={2000}
          tapeClassName={kit?.tapeClass}
          dressing={<SheetDressing occasion={occasion} />}
          overlay={<SheetDecorLayer decor={decor} />}
          onEmptyPaperClick={() => decor.selectPhoto(null)}
        />
      </div>
      {!crumple.tossing ? (
        <PhotoBar decor={decor} disabled={isSending} />
      ) : null}
      {options}
      <ComposerActions
        binRef={crumple.binRef}
        binHits={crumple.binHits}
        canSend={canSend}
        canToss={canToss}
        isSending={isSending}
        tossing={crumple.tossing}
        sendError={sendError}
        priceLabel={priceLabel}
        onSend={onSend}
        onToss={() => crumple.startToss(canToss, isSending)}
      />
      <CrumpleSheet
        active={crumple.tossing}
        sourceRef={crumple.paperRef}
        targetRef={crumple.binRef}
        onDone={crumple.handleTossed}
      />
    </section>
  )
}
