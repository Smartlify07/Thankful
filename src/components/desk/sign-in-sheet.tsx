import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import type { SignIn } from '@/hooks/use-sign-in'
import { SignInForm } from './sign-in-form'
import { SignInWaiting } from './sign-in-waiting'
import { SignedInAccount } from './signed-in-account'

const SHEET_CLASS =
  'gap-0 overflow-y-auto rounded-[18px] border-2 border-ink bg-paper p-0 text-ink shadow-hard sm:max-w-md'

export type SignInSheetProps = { signIn: SignIn }

/** One sheet: email → waiting for the link → account management. */
export function SignInSheet({ signIn }: SignInSheetProps) {
  return (
    <Dialog
      open={signIn.open}
      onOpenChange={(open) => {
        if (!open) signIn.closeSheet()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className={SHEET_CLASS}
        aria-describedby={undefined}
      >
        <DialogTitle className="sr-only">Sign in to Thankful</DialogTitle>
        <div className="px-6 py-5">
          {signIn.phase === 'account' ? (
            <SignedInAccount signIn={signIn} />
          ) : signIn.phase === 'waiting' && signIn.pending ? (
            <SignInWaiting signIn={signIn} />
          ) : (
            <SignInForm signIn={signIn} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
