import { ArcadeButton } from '@/components/studio/arcade-button'
import type { SignIn } from '@/hooks/use-sign-in'

export type SignInWaitingProps = { signIn: SignIn }

/** The link is sent; this tab finishes on its own once it is opened. */
export function SignInWaiting({ signIn }: SignInWaitingProps) {
  const email = signIn.pending?.email ?? signIn.email
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-extrabold tracking-[-0.02em]">
          Check your inbox
        </h2>
        <p className="mt-1 font-sans text-sm font-medium leading-relaxed text-muted-foreground">
          We sent a sign-in link to{' '}
          <strong className="text-ink">{email}</strong>. Open it anywhere — this
          tab finishes on its own.
        </p>
      </div>
      <ArcadeButton
        variant="outline"
        className="w-full"
        onClick={() => void signIn.request()}
        disabled={signIn.busy}
      >
        Send it again
      </ArcadeButton>
      <ArcadeButton
        variant="outline"
        className="w-full"
        onClick={signIn.cancelPending}
        disabled={signIn.busy}
      >
        Use a different email
      </ArcadeButton>
      {signIn.error ? (
        <p
          role="alert"
          className="rounded-[8px] border-2 border-coral px-2.5 py-1.5 font-sans text-sm font-semibold text-ink"
        >
          {signIn.error}
        </p>
      ) : null}
    </div>
  )
}
