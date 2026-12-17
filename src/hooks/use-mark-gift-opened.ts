import { useEffect } from 'react'
import { markGiftOpened } from '@/server/functions/messages'

const inFlight = new Set<string>()

/** Records the first open of a gift once per browser session. */
export function useMarkGiftOpened(token: string | null) {
  useEffect(() => {
    if (!token) return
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
  }, [token])
}
