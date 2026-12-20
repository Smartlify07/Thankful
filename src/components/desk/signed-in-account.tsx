import { useState } from 'react'
import { LogOut, Trash2 } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import type { SignIn } from '@/hooks/use-sign-in'

export type SignedInAccountProps = { signIn: SignIn }

/** Signed-in state: who you are, sign out, and a guarded account delete. */
export function SignedInAccount({ signIn }: SignedInAccountProps) {
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-extrabold tracking-[-0.02em]">
          Signed in
        </h2>
        <p className="mt-1 font-sans text-sm font-medium leading-relaxed text-muted-foreground">
          Your shelf follows{' '}
          <strong className="text-ink">{signIn.session?.email}</strong> on every
          device you sign in on.
        </p>
      </div>
      <ArcadeButton
        variant="outline"
        className="w-full"
        onClick={() => void signIn.signOut()}
        disabled={signIn.busy}
      >
        <LogOut aria-hidden="true" />
        Sign out
      </ArcadeButton>
      {confirming ? (
        <div className="space-y-2 rounded-[10px] border-2 border-coral p-3">
          <p className="font-sans text-sm font-semibold leading-relaxed">
            Delete this account? Your notes stay on the devices that made them,
            but the email login and every session go away.
          </p>
          <div className="flex flex-wrap gap-2">
            <ArcadeButton
              variant="destructive"
              size="sm"
              onClick={() => void signIn.removeAccount()}
              disabled={signIn.busy}
            >
              Delete account
            </ArcadeButton>
            <ArcadeButton
              variant="outline"
              size="sm"
              onClick={() => setConfirming(false)}
              disabled={signIn.busy}
            >
              Keep it
            </ArcadeButton>
          </div>
        </div>
      ) : (
        <ArcadeButton
          variant="outline"
          className="w-full"
          onClick={() => setConfirming(true)}
          disabled={signIn.busy}
        >
          <Trash2 aria-hidden="true" />
          Delete account
        </ArcadeButton>
      )}
    </div>
  )
}
