import type { StampPlacement } from '@/lib/contracts'
import { useStampDrag } from '@/hooks/use-stamp-drag'
import { STAMP_LABELS, isInkStamp } from '@/lib/stamps'
import { cn } from '@/lib/utils'
import { StampArt } from './stamp-art'

export type PlacedStampProps = {
  placement: StampPlacement
  index: number
  onMove: (id: string, x: number, y: number) => void
  onRemove: (id: string) => void
}

/** A stamp on the composer sheet: drag to nudge, tap to remove. */
export function PlacedStamp({
  placement,
  index,
  onMove,
  onRemove,
}: PlacedStampProps) {
  const handlePointerDown = useStampDrag(placement, onMove, onRemove)
  const luxe = !isInkStamp(placement.stamp)
  const label = STAMP_LABELS[placement.stamp]

  return (
    <button
      type="button"
      data-decor-ui
      aria-label={`${label} stamp — drag to move, tap to remove`}
      title="Drag to nudge · tap to remove"
      onPointerDown={handlePointerDown}
      onClick={(event) => {
        event.stopPropagation()
        if (event.detail === 0) onRemove(placement.id)
      }}
      style={{
        left: `${placement.x * 100}%`,
        top: `${placement.y * 100}%`,
        transform: `translate(-50%, -50%) rotate(${placement.r}deg)`,
        zIndex: 10 + index,
      }}
      className={cn(
        'pointer-events-auto absolute size-12 cursor-grab touch-none rounded-full p-0.5 select-none',
        'focus-visible:ring-3 focus-visible:ring-butter focus-visible:outline-none active:cursor-grabbing',
        luxe
          ? 'drop-shadow-[2px_2px_0_rgba(23,20,28,0.35)]'
          : 'mix-blend-multiply',
      )}
    >
      <StampArt stamp={placement.stamp} className="h-full w-full" />
    </button>
  )
}
