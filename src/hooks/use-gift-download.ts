import { useState } from 'react'
import type { ShareNote } from '@/hooks/use-desk'
import { downloadGiftFile } from '@/lib/gift-download'
import { getGiftByToken } from '@/server/functions/messages'

/** Downloads the offline gift file, fetching photo bytes for shelf notes. */
export function useGiftDownload(note: ShareNote) {
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)

  const handleDownload = async () => {
    setDownloading(true)
    setDownloadError(null)
    try {
      let photos = note.photos ?? []
      if ((note.design.photos?.length ?? 0) > 0 && photos.length === 0) {
        const view = await getGiftByToken({ data: { token: note.token } })
        photos = view?.photoData ?? []
      }
      await downloadGiftFile({
        recipientName: note.recipientName,
        senderName: note.senderName,
        body: note.body,
        design: note.design,
        photos,
        createdAt: note.createdAt,
        opensAt: note.opensAt,
      })
    } catch {
      setDownloadError('Couldn’t build the file — try the link instead.')
    } finally {
      setDownloading(false)
    }
  }

  return { downloading, downloadError, handleDownload }
}
