import type { SheetDecor } from '@/hooks/use-sheet-decor'
import { PhotoControls } from './photo-controls'

type PhotoBarProps = {
  decor: SheetDecor
  disabled?: boolean
}

/** Layer and remove controls for the photo selected on the sheet. */
export function PhotoBar({ decor, disabled = false }: PhotoBarProps) {
  const index = decor.photos.findIndex(
    (photo) => photo.id === decor.selectedPhotoId,
  )
  if (index < 0) return null
  const photo = decor.photos[index]

  return (
    <div className="mt-3 flex">
      <PhotoControls
        decor={decor}
        photo={photo}
        index={index}
        disabled={disabled}
      />
    </div>
  )
}
