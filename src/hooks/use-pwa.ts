import { useCallback, useEffect, useRef, useState } from 'react'

type UpdateSW = (reloadPage?: boolean) => Promise<void>

const OFFLINE_TOAST_MS = 4000

export interface PwaState {
  needRefresh: boolean
  offlineReady: boolean
  reload: () => void
  dismissUpdate: () => void
  dismissOffline: () => void
}

export function usePwa(): PwaState {
  const [needRefresh, setNeedRefresh] = useState(false)
  const [offlineReady, setOfflineReady] = useState(false)
  const updateSWRef = useRef<UpdateSW | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

    let cancelled = false
    void import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (cancelled) return
        updateSWRef.current = registerSW({
          immediate: true,
          onNeedRefresh() {
            if (!cancelled) setNeedRefresh(true)
          },
          onOfflineReady() {
            if (!cancelled) setOfflineReady(true)
          },
        })
      })
      .catch(() => {
        // Service workers unavailable (private mode or unsupported browser).
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!offlineReady) return
    const timeout = window.setTimeout(
      () => setOfflineReady(false),
      OFFLINE_TOAST_MS,
    )
    return () => window.clearTimeout(timeout)
  }, [offlineReady])

  const reload = useCallback(() => {
    void updateSWRef.current?.(true)
  }, [])

  const dismissUpdate = useCallback(() => setNeedRefresh(false), [])
  const dismissOffline = useCallback(() => setOfflineReady(false), [])

  return { needRefresh, offlineReady, reload, dismissUpdate, dismissOffline }
}
