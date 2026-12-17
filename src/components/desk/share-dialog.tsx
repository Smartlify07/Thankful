import { Dialog, DialogContent } from '@/components/ui/dialog'
import type { ShareNote } from '@/hooks/use-desk'
import { ShareDialogBody } from './share-dialog-body'

export type ShareDialogProps = {
  note: ShareNote | null
  onClose: () => void
}

/** Modal shown after sealing a note, or from the shelf's Share action. */
export function ShareDialog({ note, onClose }: ShareDialogProps) {
  return (
    <Dialog
      open={Boolean(note)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {note ? (
        <DialogContent
          showCloseButton={false}
          className="max-h-[92svh] gap-0 overflow-y-auto rounded-[18px] border-2 border-ink bg-paper p-0 text-ink shadow-hard sm:max-w-md"
        >
          <ShareDialogBody note={note} onClose={onClose} />
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
