import { useEffect, useRef, useState } from 'react'
import { Check, Copy, MessageCircle } from 'lucide-react'
import {
  ArcadeButton,
  arcadeButtonVariants,
} from '@/components/studio/arcade-button'
import { whatsappShareUrl } from '@/lib/format'

export type ShareLinkActionsProps = {
  url: string
  recipientName: string
}

/** Copy-link button (fixed-width label swap) next to the WhatsApp share link. */
export function ShareLinkActions({ url, recipientName }: ShareLinkActionsProps) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <ArcadeButton
        variant="secondary"
        className="min-w-[128px]"
        onClick={handleCopy}
      >
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? 'Copied!' : 'Copy link'}
      </ArcadeButton>
      <a
        href={whatsappShareUrl(url, recipientName)}
        target="_blank"
        rel="noreferrer"
        className={arcadeButtonVariants({ variant: 'primary' })}
      >
        <MessageCircle aria-hidden="true" />
        WhatsApp
      </a>
    </div>
  )
}
