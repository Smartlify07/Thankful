import { Link } from '@tanstack/react-router'
import { arcadeButtonVariants } from '@/components/studio/arcade-button'
import { Sticker } from '@/components/studio/sticker'
import { cn } from '@/lib/utils'

/** Shown when a gift token is unknown, deleted or expired. */
export function GiftMissing() {
  return (
    <main className="desk-dots flex min-h-svh items-center justify-center bg-cobalt px-5 py-12 text-ink">
      <div className="w-full max-w-md rotate-[-0.4deg] rounded-[16px] border-2 border-ink bg-paper px-6 py-8 text-center shadow-hard sm:px-8">
        <Sticker
          name="moon"
          color="sky"
          size={56}
          rotation={-8}
          className="mx-auto"
        />
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-[-0.03em]">
          This gift isn&rsquo;t here
        </h1>
        <p className="mt-2 font-sans text-sm font-medium leading-relaxed text-muted-foreground">
          The link may be mistyped, or the note was tossed back into the bin.
        </p>
        <Link
          to="/"
          className={cn(arcadeButtonVariants({ variant: 'secondary' }), 'mt-6')}
        >
          Write your own
        </Link>
      </div>
    </main>
  )
}
