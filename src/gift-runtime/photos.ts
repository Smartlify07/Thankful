/** Kept in step with `src/lib/photos.ts` by a unit test. */
export const MAX_PHOTOS = 3
export const MAX_PHOTO_DATA_URL = 600_000

const PHOTO_DATA_URL_PATTERN =
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/

export function isGiftPhotoDataUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= MAX_PHOTO_DATA_URL &&
    PHOTO_DATA_URL_PATTERN.test(value)
  )
}
