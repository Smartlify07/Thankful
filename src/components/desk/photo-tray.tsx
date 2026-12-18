import { useRef } from 'react'
import { ImagePlus } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import type { SheetDecor } from '@/hooks/use-sheet-decor'
import { formatNaira, PHOTO_PRICE_NAIRA } from '@/lib/occasions'
import { MAX_PHOTOS } from '@/lib/photos'
import { PhotoControls } from './photo-controls'

export function PhotoTray({
  decor,
  disabled = false,
}: {
  decor: SheetDecor
  disabled?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const selectedIndex = decor.photos.findIndex(
    (photo) => photo.id === decor.selectedPhotoId,
  )
  const full = decor.photos.length >= MAX_PHOTOS

  return (
    <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
      <div>
        <p className="mb-1.5 font-sans text-xs font-semibold text-muted-foreground">
          Photos · {decor.photos.length}/{MAX_PHOTOS}{' '}
          <span className="font-mono text-[10px] font-medium tracking-[0.14em] uppercase">
            · {formatNaira(PHOTO_PRICE_NAIRA)} this note
          </span>
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          aria-label="Choose photos"
          disabled={disabled || decor.photoBusy || full}
          onChange={(event) => {
            const files = Array.from(event.target.files ?? [])
            event.target.value = ''
            void decor.addPhotoFiles(files)
          }}
          className="sr-only"
        />
        <ArcadeButton
          size="sm"
          variant="outline"
          disabled={disabled || decor.photoBusy || full}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus aria-hidden="true" />
          {decor.photoBusy
            ? 'Adding photo…'
            : decor.photos.length > 0
              ? 'Add another photo'
              : 'Add photo'}
        </ArcadeButton>
      </div>
      {selectedIndex >= 0 ? (
        <PhotoControls
          decor={decor}
          photo={decor.photos[selectedIndex]}
          index={selectedIndex}
          disabled={disabled}
        />
      ) : decor.photos.length > 0 ? (
        <p className="self-center font-sans text-xs font-medium text-muted-foreground">
          Tap a photo on the paper to resize, tilt or layer it.
        </p>
      ) : null}
    </div>
  )
}
