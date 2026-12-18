import { DeskStage } from '@/components/studio/desk-stage'
import { useDesk } from '@/hooks/use-desk'
import { ComposerPanel } from './composer-panel'
import { DeskHeader } from './desk-header'
import { ShareDialog } from './share-dialog'
import { SheetOptions } from './sheet-options'
import { ShelfPanel } from './shelf-panel'
import { UndoBar } from './undo-bar'

/** The Thankful desk: paper composer on the left, shelf on the right. */
export function DeskPage() {
  const desk = useDesk()

  return (
    <>
      <DeskStage decorated>
        <DeskHeader saveState={desk.saveState} />
        <div className="mt-8 grid items-start gap-9 lg:mt-10 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-10">
          <ComposerPanel
            recipientName={desk.draft.recipientName}
            senderName={desk.draft.senderName}
            body={desk.draft.body}
            occasion={desk.occasion}
            onRecipientChange={(value) => desk.updateField('recipientName', value)}
            onSenderChange={(value) => desk.updateField('senderName', value)}
            onBodyChange={(value) => desk.updateField('body', value)}
            canSend={desk.canSend}
            canToss={desk.canToss}
            isSending={desk.isSending}
            sendError={desk.sendError}
            onSend={desk.send}
            onTossed={desk.handleSheetTossed}
            options={
              <SheetOptions
                occasion={desk.occasion}
                onOccasionChange={desk.setOccasion}
                disabled={desk.isSending}
              />
            }
          />
          <ShelfPanel
            entries={desk.shelfEntries}
            ready={desk.shelfReady}
            error={desk.shelfError}
            onOpenDraft={desk.openDraft}
            onTossDraft={desk.tossDraft}
            onShareNote={desk.shareMessage}
            onTossNote={desk.tossNote}
          />
        </div>
      </DeskStage>
      <ShareDialog note={desk.shareNote} onClose={desk.closeShare} />
      <UndoBar
        pending={desk.pending}
        onUndo={desk.undo}
        onDismiss={desk.dismissUndo}
      />
    </>
  )
}
