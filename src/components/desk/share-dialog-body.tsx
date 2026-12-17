import { useState } from 'react'
import { Download, LoaderCircle } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import {
  DialogClose,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ShareNote } from '@/hooks/use-desk'
import { giftUrl } from '@/lib/format'
import { downloadGiftFile } from '@/lib/gift-download'
import { ShareLinkActions } from './share-link-actions'

export type ShareDialogBodyProps = {
  note: ShareNote
  onClose: () => void
}

/** Sealed header, gift link, share actions and offline file download. */
export function ShareDialogBody({ note, onClose }: ShareDialogBodyProps) {
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const url = giftUrl(note.path)

  const handleDownload = async () => {
    setDownloading(true)
    setDownloadError(null)
    try {
      await downloadGiftFile(note)
    } catch {
      setDownloadError('Couldn’t build the file — try the link instead.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <>
      <div className="border-b-2 border-ink bg-butter px-6 py-5">
        <DialogTitle className="font-display text-2xl font-extrabold leading-tight tracking-[-0.03em] text-ink">
          Sealed for {note.recipientName}
        </DialogTitle>
        <DialogDescription className="mt-1 font-sans text-sm font-medium leading-relaxed text-ink/80">
          Send the link, or hand over the gift file. Either way, they get a box
          to tap open.
        </DialogDescription>
      </div>

      <div className="space-y-4 px-6 py-5">
        <div>
          <label
            htmlFor="gift-link"
            className="mb-1.5 block font-sans text-xs font-semibold text-muted-foreground"
          >
            Gift link
          </label>
          <input
            id="gift-link"
            type="text"
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
            className="h-12 w-full rounded-[10px] border-2 border-ink bg-background px-3 font-sans text-sm font-medium text-ink selection:bg-butter focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2"
          />
        </div>

        <ShareLinkActions url={url} recipientName={note.recipientName} />

        <ArcadeButton
          variant="ink"
          className="w-full"
          onClick={handleDownload}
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
          <p role="alert" className="rounded-[8px] border-2 border-coral px-2.5 py-1.5 font-sans text-sm font-semibold text-ink">
            {downloadError}
          </p>
        ) : null}
        <p className="font-sans text-xs font-medium leading-relaxed text-muted-foreground">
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
