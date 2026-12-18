import { renderStampSvg } from '@/gift-runtime/stamps'
import type { StampId } from '@/lib/stamps'
import { cn } from '@/lib/utils'

export type StampArtProps = {
  stamp: StampId
  /** ISO date for the postmark; defaults to today when omitted. */
  date?: string
  className?: string
}

/** Renders the runtime's own stamp SVG so composer and gift match exactly. */
export function StampArt({ stamp, date, className }: StampArtProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none block [&_svg]:block [&_svg]:h-full [&_svg]:w-full',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: renderStampSvg(stamp, date) }}
    />
  )
}
