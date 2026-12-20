import { useMemo, useRef } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { GiftMissing } from '@/components/gift/gift-missing'
import { renderGiftHtml } from '@/gift-runtime'
import { useMakeYourOwn } from '@/hooks/use-make-your-own'
import { useMarkGiftOpened } from '@/hooks/use-mark-gift-opened'
import { isGiftTokenFormat } from '@/lib/gift-token'
import { isLockedUntil } from '@/lib/lock-time'
import { getGiftByToken } from '@/server/functions/messages'

export const Route = createFileRoute('/g/$token')({
  loader: async ({ params }) => {
    if (!isGiftTokenFormat(params.token)) return { gift: null }
    return { gift: await getGiftByToken({ data: { token: params.token } }) }
  },
  head: ({ loaderData }) => {
    const gift = loaderData?.gift
    if (!gift) {
      return {
        meta: [
          { title: 'Gift not found — Thankful' },
          { name: 'robots', content: 'noindex' },
        ],
      }
    }
    const title = `A thank-you for ${gift.recipientName} · Thankful`
    const description = `${gift.senderName.trim() || 'Someone'} wrote you a thank-you note. Tap the box to open it.`
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { name: 'robots', content: 'noindex' },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary' },
        { name: 'twitter:title', content: title },
        { name: 'twitter:description', content: description },
      ],
    }
  },
  component: GiftRoute,
})

function GiftRoute() {
  const { gift } = Route.useLoaderData()
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const locked = isLockedUntil(gift?.opensAt ?? null)
  useMarkGiftOpened(gift?.token ?? null, { locked, iframeRef })
  useMakeYourOwn(iframeRef)
  const html = useMemo(
    () =>
      gift
        ? renderGiftHtml(
            {
              recipientName: gift.recipientName,
              senderName: gift.senderName,
              body: gift.body,
              design: gift.design,
              photos: gift.photoData,
              createdAt: gift.createdAt,
              opensAt: gift.opensAt ?? undefined,
            },
            { makeYourOwn: true },
          )
        : '',
    [gift],
  )

  if (!gift) return <GiftMissing />

  return (
    <main className="fixed inset-0 bg-cobalt">
      <h1 className="sr-only">A thank-you for {gift.recipientName}</h1>
      <iframe
        ref={iframeRef}
        title={`A thank-you for ${gift.recipientName}`}
        srcDoc={html}
        sandbox="allow-scripts"
        className="block h-full w-full border-0"
      />
    </main>
  )
}
