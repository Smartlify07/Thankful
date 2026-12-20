import { LoaderCircle, Mail } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import { Input } from '@/components/ui/input'
import type { SignIn } from '@/hooks/use-sign-in'

export type SignInFormProps = { signIn: SignIn }

/** The email step: one field, one link, no password. */
export function SignInForm({ signIn }: SignInFormProps) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-extrabold tracking-[-0.02em]">
          Keep your shelf
        </h2>
        <p className="mt-1 font-sans text-sm font-medium leading-relaxed text-muted-foreground">
          One link, no password. Your notes follow you to every device you sign
          in on.
        </p>
      </div>
      <div>
        <label
          htmlFor="sign-in-email"
          className="mb-1.5 block font-sans text-xs font-semibold text-muted-foreground"
        >
          Email
        </label>
        <Input
          id="sign-in-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={signIn.email}
          onChange={(event) => signIn.setEmail(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              void signIn.request()
            }
          }}
        />
      </div>
      <ArcadeButton
        variant="primary"
        className="w-full"
        onClick={() => void signIn.request()}
        disabled={signIn.busy || !signIn.email.trim()}
      >
        {signIn.busy ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        ) : (
          <Mail aria-hidden="true" />
        )}
        Email me a link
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
