import { MoveDiagonal2, RotateCw } from 'lucide-react'
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react'
import type { PhotoPlacement } from '@/lib/contracts'
import { usePhotoGesture } from '@/hooks/use-photo-gesture'
import { PhotoPrint } from './photo-print'

export type PlacedPhotoProps = {
  photo: PhotoPlacement
  index: number
  dataUrl: string
  selected: boolean
  onSelect: (id: string | null) => void
  onChange: (patch: Partial<PhotoPlacement>) => void
  onRemove: (id: string) => void
}

const HANDLE =
  'absolute z-30 grid size-7 touch-none place-items-center rounded-full border-2 border-ink text-ink shadow-hard-xs focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-cobalt/70'

/** A photo on the composer sheet: drag to move, handles to resize and tilt. */
export function PlacedPhoto({
  photo,
  index,
  dataUrl,
  selected,
  onSelect,
  onChange,
  onRemove,
}: PlacedPhotoProps) {
  const gesture = usePhotoGesture(photo, onChange)
  const label = `Photo ${index + 1}`
  const stop = (event: ReactPointerEvent | ReactMouseEvent) =>
    event.stopPropagation()

  return (
    <div
      data-decor-ui
      role="group"
      tabIndex={0}
      aria-label={`${label}${selected ? ', selected' : ''}`}
      onPointerDown={(event) => {
        onSelect(photo.id)
        gesture.startMove(event)
      }}
      onClick={stop}
      onFocus={() => onSelect(photo.id)}
      onKeyDown={(event) => {
        if (selected && (event.key === 'Delete' || event.key === 'Backspace')) {
          event.preventDefault()
          onRemove(photo.id)
        }
      }}
      style={
        {
          left: `${photo.x * 100}%`,
          top: `${photo.y * 100}%`,
          '--w': `${photo.w * 100}%`,
          '--r': `${photo.r}deg`,
          zIndex: 20 + index,
        } as CSSProperties
      }
      className="paper-photo pointer-events-auto cursor-grab touch-none rounded-[4px] select-none focus-visible:outline-none active:cursor-grabbing"
    >
      <PhotoPrint dataUrl={dataUrl} aspect={photo.aspect} selected={selected} />
      {selected ? (
        <>
          <button
            type="button"
            data-decor-ui
            aria-label={`Tilt ${label.toLowerCase()}`}
            title="Drag to tilt"
            onPointerDown={gesture.startRotate}
            onClick={stop}
            className={`${HANDLE} -top-5 left-1/2 -translate-x-1/2 cursor-grab bg-sky active:cursor-grabbing`}
          >
            <RotateCw aria-hidden="true" className="size-3.5" />
          </button>
          <button
            type="button"
            data-decor-ui
            aria-label={`Resize ${label.toLowerCase()}`}
            title="Drag to resize"
            onPointerDown={gesture.startResize}
            onClick={stop}
            className={`${HANDLE} -right-3 -bottom-3 cursor-nwse-resize bg-butter`}
          >
            <MoveDiagonal2 aria-hidden="true" className="size-3.5" />
          </button>
        </>
      ) : null}
    </div>
  )
}
