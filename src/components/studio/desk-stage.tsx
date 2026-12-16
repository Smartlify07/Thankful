import type { ReactNode } from 'react'
import { Sticker } from '@/components/studio/sticker'
import { cn } from '@/lib/utils'

export type DeskStageProps = {
  children: ReactNode
  className?: string
  /** Adds quiet die-cut stickers in the corners on wide screens. */
  decorated?: boolean
}

/** Full-height cobalt cutting-mat stage with dotted grid. */
export function DeskStage({
  children,
  className,
  decorated = false,
}: DeskStageProps) {
  return (
    <section
      className={cn(
        'desk-dots relative isolate min-h-svh overflow-hidden bg-cobalt text-paper',
        className,
      )}
    >
      {decorated ? <DeskCorners /> : null}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 py-10 sm:px-10 sm:py-14">
        {children}
      </div>
    </section>
  )
}

function DeskCorners() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 hidden xl:block"
    >
      <Sticker
        name="smiley"
        color="butter"
        size={64}
        rotation={-14}
        className="absolute left-6 top-8"
      />
      <Sticker
        name="bolt"
        color="coral"
        size={56}
        rotation={12}
        className="absolute right-7 top-12"
      />
      <Sticker
        name="flower"
        color="mint"
        size={60}
        rotation={10}
        className="absolute bottom-12 left-8"
      />
      <Sticker
        name="heart"
        color="sky"
        size={56}
        rotation={-12}
        className="absolute bottom-10 right-7"
      />
    </div>
  )
}
