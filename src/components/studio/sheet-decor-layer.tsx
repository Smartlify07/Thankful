import type { SheetDecor } from '@/hooks/use-sheet-decor'
import { PlacedPhoto } from './placed-photo'
import { PlacedStamp } from './placed-stamp'

/** Stamps and photos layered on top of the composer paper. */
export function SheetDecorLayer({ decor }: { decor: SheetDecor }) {
  if (decor.stamps.length === 0 && decor.photos.length === 0) return null
  return (
    <div data-decor-ui className="pointer-events-none absolute inset-0">
      {decor.stamps.map((stamp, index) => (
        <PlacedStamp
          key={stamp.id}
          placement={stamp}
          index={index}
          onMove={decor.moveStamp}
          onRemove={decor.removeStamp}
        />
      ))}
      {decor.photos.map((photo, index) => {
        const dataUrl = decor.photoData[photo.id]
        if (!dataUrl) return null
        return (
          <PlacedPhoto
            key={photo.id}
            photo={photo}
            index={index}
            dataUrl={dataUrl}
            selected={decor.selectedPhotoId === photo.id}
            onSelect={decor.selectPhoto}
            onChange={(patch) => decor.updatePhoto(photo.id, patch)}
            onRemove={decor.removePhoto}
          />
        )
      })}
    </div>
  )
}
