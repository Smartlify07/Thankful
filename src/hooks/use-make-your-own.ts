import { useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import type { RefObject } from 'react'

/**
 * The gift runtime lives in a sandboxed iframe and cannot navigate the app, so
 * its postscript posts `thankful:make-your-own` and the gift page takes the
 * reader to the desk.
 */
export function useMakeYourOwn(
  iframeRef: RefObject<HTMLIFrameElement | null>,
): void {
  const navigate = useNavigate()

  useEffect(() => {
    const onMessage = (event: MessageEvent<unknown>) => {
      const frameWindow = iframeRef.current?.contentWindow
      if (!frameWindow || event.source !== frameWindow) return
      const type = (event.data as { type?: unknown } | null)?.type
      if (type === 'thankful:make-your-own') void navigate({ to: '/' })
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [iframeRef, navigate])
}
