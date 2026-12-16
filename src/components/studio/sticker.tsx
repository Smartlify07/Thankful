import type { StickerColor, StickerName } from '@/components/studio/stickers'
import {
  STICKER_COLORS,
  STICKER_DEFAULT_COLORS,
  StickerMark,
} from '@/components/studio/stickers'
import { cn } from '@/lib/utils'

export type StickerProps = {
  name: StickerName
  color?: StickerColor
  size?: number
  rotation?: number
  className?: string
  /** When set, the sticker becomes a labelled image instead of decoration. */
  title?: string
}

/**
 * Die-cut SVG sticker: coloured disc, 3px ink outline, hard ink offset shadow.
 * Decorative (aria-hidden) unless `title` gives it meaning.
 */
export function Sticker({
  name,
  color,
  size = 44,
  rotation = 0,
  className,
  title,
}: StickerProps) {
  const fill = STICKER_COLORS[color ?? STICKER_DEFAULT_COLORS[name]]
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      className={cn('inline-block shrink-0 select-none', className)}
      style={{
        transform: `rotate(${rotation}deg)`,
        filter: 'drop-shadow(2.5px 3px 0 var(--ink))',
      }}
    >
      {title ? <title>{title}</title> : null}
      <circle
        cx="24"
        cy="24"
        r="21"
        fill={fill}
        stroke="var(--ink)"
        strokeWidth="3"
      />
      <StickerMark name={name} />
    </svg>
  )
}
