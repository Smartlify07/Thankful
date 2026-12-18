import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import type { SheetDecor } from '@/hooks/use-sheet-decor'
import type { PhotoPlacement } from '@/lib/contracts'

export type PhotoControlsProps = {
  decor: SheetDecor
  photo: PhotoPlacement
  index: number
  disabled?: boolean
}

/** Layer-order and remove controls for the selected photo. */
export function PhotoControls({
  decor,
  photo,
  index,
  disabled = false,
}: PhotoControlsProps) {
  return (
    <div className="min-w-[220px] flex-1 rounded-[12px] border-2 border-ink bg-paper px-3 py-2 text-ink shadow-hard-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-sans text-xs font-semibold">
          Photo {index + 1}
        </span>
        <ArcadeButton
          size="sm"
          variant="outline"
          aria-label="Send photo back"
          disabled={disabled || index <= 0}
          onClick={() => decor.reorderPhoto(photo.id, 'back')}
        >
          <ArrowDown aria-hidden="true" />
          Back
        </ArcadeButton>
        <ArcadeButton
          size="sm"
          variant="outline"
          aria-label="Bring photo forward"
          disabled={disabled || index >= decor.photos.length - 1}
          onClick={() => decor.reorderPhoto(photo.id, 'forward')}
        >
          <ArrowUp aria-hidden="true" />
          Front
        </ArcadeButton>
        <ArcadeButton
          size="sm"
          variant="destructive"
          aria-label="Remove photo"
          disabled={disabled}
          onClick={() => decor.removePhoto(photo.id)}
        >
          <Trash2 aria-hidden="true" />
          Remove
        </ArcadeButton>
      </div>
      <p className="mt-2 font-sans text-xs font-medium text-muted-foreground">
        Drag to move · pinch or corner dot resizes · top dot tilts.
      </p>
    </div>
  )
}
