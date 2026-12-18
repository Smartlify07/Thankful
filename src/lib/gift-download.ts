import type { GiftView, PhotoUpload } from '@/lib/contracts'
import { giftFileName } from './format'

export type GiftDownloadPayload = Pick<
  GiftView,
  'recipientName' | 'senderName' | 'body' | 'design' | 'createdAt' | 'opensAt'
> & {
  /** Processed photo bytes to embed inside the offline document. */
  photos?: PhotoUpload[]
}

/** Renders the self-contained gift HTML and hands it to the browser as a download. */
export async function downloadGiftFile(
  payload: GiftDownloadPayload,
): Promise<void> {
  const { renderGiftHtml } = await import('@/gift-runtime')
  const html = renderGiftHtml({
    recipientName: payload.recipientName,
    senderName: payload.senderName,
    body: payload.body,
    design: payload.design,
    photos: payload.photos ?? [],
    createdAt: payload.createdAt,
    opensAt: payload.opensAt ?? undefined,
  })
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const objectUrl = URL.createObjectURL(blob)
  try {
    const anchor = document.createElement('a')
    anchor.href = objectUrl
    anchor.download = giftFileName(payload.recipientName)
    anchor.rel = 'noopener'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500)
  }
}
