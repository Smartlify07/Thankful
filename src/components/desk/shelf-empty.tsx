import { Sticker } from '@/components/studio/sticker'

export type ShelfEmptyProps = {
  signedIn: boolean
  onSignIn: () => void
}

/** Empty shelf, with a sign-in door when this device might be a fresh one. */
export function ShelfEmpty({ signedIn, onSignIn }: ShelfEmptyProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[12px] border-2 border-dashed border-ink/35 px-4 py-7 text-center">
      <Sticker name="heart" color="coral" size={40} rotation={-6} />
      <p className="font-display text-lg font-extrabold tracking-[-0.02em]">
        Nothing here yet.
      </p>
      <p className="max-w-[24ch] font-sans text-sm font-medium leading-relaxed text-muted-foreground">
        Write on the paper — drafts land here on their own.
      </p>
      {signedIn ? null : (
        <button
          type="button"
          onClick={onSignIn}
          className="mt-1 font-sans text-sm font-semibold text-cobalt underline underline-offset-4"
        >
          Already have notes? Sign in
        </button>
      )}
    </div>
  )
}
