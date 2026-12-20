import { useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { SheetDecor } from '@/hooks/use-sheet-decor'
import { formatNaira, PHOTO_PRICE_NAIRA } from '@/lib/occasions'
import { MAX_PHOTOS } from '@/lib/photos'
import {
  RAIL_BADGE,
  RAIL_CAPTION,
  RAIL_POPOVER,
  RAIL_PRICE,
  RAIL_TRIGGER,
} from './insert-rail-styles'

type InsertPhotoMenuProps = {
  decor: SheetDecor
  disabled?: boolean
}

/** Photo picker: one file input, the count and the one-off price. */
export function InsertPhotoMenu({
  decor,
  disabled = false,
}: InsertPhotoMenuProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const full = decor.photos.length >= MAX_PHOTOS

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Insert photo"
          disabled={disabled}
          className={RAIL_TRIGGER}
        >
          <ImagePlus aria-hidden="true" />
          {decor.photos.length > 0 ? (
            <span aria-hidden="true" className={RAIL_BADGE}>
              {decor.photos.length}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className={RAIL_POPOVER}>
        <p className={RAIL_CAPTION}>
          Photos · {decor.photos.length}/{MAX_PHOTOS}{' '}
          <span className={RAIL_PRICE}>
            · {formatNaira(PHOTO_PRICE_NAIRA)} at seal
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
            void decor.addPhotoFiles(files).finally(() => setOpen(false))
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
            : full
              ? 'Three photos is the max'
              : decor.photos.length > 0
                ? 'Add another photo'
                : 'Add photo'}
        </ArcadeButton>
        {decor.photoError ? (
          <p
            role="alert"
            className="mt-2 font-sans text-xs font-semibold text-destructive"
          >
            {decor.photoError}
          </p>
        ) : null}
        {decor.photos.length > 0 ? (
          <p className="mt-2 font-sans text-xs font-medium text-muted-foreground">
            Tap a photo on the paper to resize, tilt or layer it.
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
