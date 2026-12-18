import { Download, LoaderCircle } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import {
  DialogClose,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ShareNote } from '@/hooks/use-desk'
import { useGiftDownload } from '@/hooks/use-gift-download'
import { giftUrl } from '@/lib/format'
import { formatLockTime, isLockedUntil } from '@/lib/lock-time'
import { getOccasion } from '@/lib/occasions'
import { ShareLinkActions } from './share-link-actions'
import { ShareLinkField } from './share-link-field'

export type ShareDialogBodyProps = {
  note: ShareNote
  onClose: () => void
}

/** Sealed header, gift link, share actions and offline file download. */
export function ShareDialogBody({ note, onClose }: ShareDialogBodyProps) {
  const { downloading, downloadError, handleDownload } = useGiftDownload(note)
  const url = giftUrl(note.path)
  const kit = getOccasion(note.design.occasion ?? null)

  return (
    <>
      <div className="border-b-2 border-ink bg-butter px-6 py-5">
        <DialogTitle className="font-display text-2xl leading-tight font-extrabold tracking-[-0.03em] text-ink">
          Sealed for {note.recipientName}
        </DialogTitle>
        <DialogDescription className="mt-1 font-sans text-sm leading-relaxed font-medium text-ink/80">
          {kit
            ? `They’ll open a ${kit.label.toLowerCase()} box packed with stickers.`
            : 'They get a box to tap open.'}{' '}
          {note.opensAt && isLockedUntil(note.opensAt)
            ? `It stays shut until ${formatLockTime(note.opensAt)} — they’ll see a countdown until then. `
            : ''}
          Send the link, or hand over the gift file.
        </DialogDescription>
      </div>

      <div className="space-y-4 px-6 py-5">
        <ShareLinkField url={url} />
        <ShareLinkActions url={url} recipientName={note.recipientName} />

        <ArcadeButton
          variant="ink"
          className="w-full"
          onClick={() => void handleDownload()}
          disabled={downloading}
        >
          {downloading ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          ) : (
            <Download aria-hidden="true" />
          )}
          Download gift file (.html)
        </ArcadeButton>
        {downloadError ? (
          <p
            role="alert"
            className="rounded-[8px] border-2 border-coral px-2.5 py-1.5 font-sans text-sm font-semibold text-ink"
          >
            {downloadError}
          </p>
        ) : null}
        <p className="font-sans text-xs leading-relaxed font-medium text-muted-foreground">
          The file works offline — double-click it and the box is right there.
        </p>

        <DialogClose asChild>
          <ArcadeButton variant="outline" className="w-full" onClick={onClose}>
            Done
          </ArcadeButton>
        </DialogClose>
      </div>
    </>
  )
}
