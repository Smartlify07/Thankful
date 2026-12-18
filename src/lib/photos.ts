/** Up to this many pictures can sit on one note (₦500 once for the note). */
export const MAX_PHOTOS = 3

/** Largest processed photo data URL we accept or store (about 450 KB of bytes). */
export const MAX_PHOTO_DATA_URL = 600_000

/** Refuse absurd source files before decoding them on the device. */
export const MAX_PHOTO_FILE_BYTES = 20 * 1024 * 1024

const PHOTO_DATA_URL_PATTERN =
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/

/** Only our own processed JPEG/PNG/WebP data URLs are valid photo payloads. */
export function isPhotoDataUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= MAX_PHOTO_DATA_URL &&
    PHOTO_DATA_URL_PATTERN.test(value)
  )
}
