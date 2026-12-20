import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { LoaderCircle, MailCheck, MailX } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import { useOwnerKey } from '@/hooks/use-owner-key'
import { verifyMagicLink } from '@/server/functions/auth'

type VerifyState = 'checking' | 'ok' | 'failed'

/** Opening a sign-in link: consume it once, then point back at the desk. */
export function VerifyPage({ token }: { token: string }) {
  const ownerKey = useOwnerKey()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [state, setState] = useState<VerifyState>('checking')
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    if (!token) {
      started.current = true
      setState('failed')
      return
    }
    if (!ownerKey) return
    started.current = true
    verifyMagicLink({ data: { token, ownerKey } })
      .then(async (result) => {
        setState(result.ok ? 'ok' : 'failed')
        if (!result.ok) return
        window.history.replaceState({}, '', '/auth/verify')
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['session'] }),
          queryClient.invalidateQueries({ queryKey: ['shelf'] }),
        ])
      })
      .catch(() => setState('failed'))
  }, [ownerKey, token, queryClient])

  return (
    <main className="flex min-h-screen items-center justify-center bg-cobalt p-5">
      <div className="w-full max-w-md rotate-[0.4deg] rounded-[16px] border-2 border-ink bg-paper p-8 text-center text-ink shadow-hard">
        {state === 'checking' ? (
          <LoaderCircle
            aria-hidden="true"
            className="mx-auto size-8 animate-spin text-cobalt"
          />
        ) : state === 'ok' ? (
          <MailCheck
            aria-hidden="true"
            className="mx-auto size-8 text-cobalt"
          />
        ) : (
          <MailX aria-hidden="true" className="mx-auto size-8 text-coral" />
        )}
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-[-0.03em]">
          {state === 'checking'
            ? 'Signing you in…'
            : state === 'ok'
              ? 'You’re in'
              : 'That link can’t be used'}
        </h1>
        <p className="mt-2 font-sans text-sm font-medium leading-relaxed text-muted-foreground">
          {state === 'checking'
            ? 'One moment while we check your link.'
            : state === 'ok'
              ? 'This browser is signed in. Your shelf follows you now.'
              : 'It may have expired or been opened already. Ask for a fresh one from the desk.'}
        </p>
        {state === 'checking' ? null : (
          <ArcadeButton
            variant="primary"
            className="mt-6 w-full"
            onClick={() => void navigate({ to: '/' })}
          >
            Back to the desk
          </ArcadeButton>
        )}
      </div>
    </main>
  )
}
