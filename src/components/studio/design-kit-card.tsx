import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type KitCardProps = {
  title: string
  note?: string
  children: ReactNode
  className?: string
}

/** Paper swatch board used by the /design preview route. */
export function KitCard({ title, note, children, className }: KitCardProps) {
  return (
    <section
      className={cn(
        'relative rounded-[10px] border-2 border-ink bg-paper p-5 text-ink shadow-hard sm:p-6',
        className,
      )}
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.04em]">
          {title}
        </h2>
        {note ? (
          <p className="font-sans text-xs font-medium text-muted-foreground">
            {note}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  )
}
