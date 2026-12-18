import { useEffect } from 'react'
import type { RefObject } from 'react'
import { markGiftOpened } from '@/server/functions/messages'

const inFlight = new Set<string>()

/** Marks a gift opened once per browser session. */
function markOnce(token: string): void {
  const storageKey = `thankful:opened:${token}`
  try {
    if (window.sessionStorage.getItem(storageKey)) return
  } catch {
    // Private mode: fall through to the in-memory guard.
  }
  if (inFlight.has(token)) return
  inFlight.add(token)
  void markGiftOpened({
    data: { token, meta: { ua: navigator.userAgent.slice(0, 200) } },
  })
    .then(() => {
      try {
        window.sessionStorage.setItem(storageKey, '1')
      } catch {
        // Ignore storage failures; the server already coalesced the open.
      }
    })
    .catch(() => {
      inFlight.delete(token)
    })
}

/**
 * Records the first open of a gift. A locked gift only counts as opened once
 * its box really opens: the runtime inside the iframe posts
 * `thankful:gift-opened` at that moment.
 */
export function useMarkGiftOpened(
  token: string | null,
  options: { locked?: boolean; iframeRef?: RefObject<HTMLIFrameElement | null> } = {},
): void {
  const { locked = false, iframeRef } = options

  useEffect(() => {
    if (!token || locked) return
    markOnce(token)
  }, [token, locked])

  useEffect(() => {
    if (!token || !locked) return
    const onMessage = (event: MessageEvent<unknown>) => {
      const frameWindow = iframeRef?.current?.contentWindow
      const type = (event.data as { type?: unknown } | null)?.type
      if (frameWindow && event.source === frameWindow && type === 'thankful:gift-opened') {
        markOnce(token)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [token, locked, iframeRef])
}
