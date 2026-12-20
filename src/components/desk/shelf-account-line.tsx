import { UserRound } from 'lucide-react'
import type { SessionView } from '@/lib/contracts'

export type ShelfAccountLineProps = {
  account: SessionView | null
  onSignIn: () => void
}

/** Quiet sign-in / account line at the bottom of the shelf. */
export function ShelfAccountLine({ account, onSignIn }: ShelfAccountLineProps) {
  return (
    <button
      type="button"
      onClick={onSignIn}
      className="mt-5 flex w-full items-center gap-2 border-t-2 border-dashed border-ink/20 pt-4 text-left font-sans text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-ink hover:underline"
    >
      <UserRound aria-hidden="true" className="size-3.5 shrink-0" />
      {account
        ? `Signed in as ${account.email}`
        : 'Sign in to keep your shelf on every device'}
    </button>
  )
}
