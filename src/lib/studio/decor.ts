import type {
  PhotoPlacement,
  PhotoUpload,
  StampPlacement,
} from '@/lib/contracts'
import type { Draft } from '@/lib/draft-schema'
import { MAX_FREE_STAMPS, MAX_STAMPS, isInkStamp } from '@/lib/stamps'
import type { StampId } from '@/lib/stamps'
import { MAX_PHOTOS } from '@/lib/photos'

export const PHOTO_MIN_W = 0.12
export const PHOTO_MAX_W = 0.85
export const PHOTO_MIN_ASPECT = 0.2
export const PHOTO_MAX_ASPECT = 5

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Wrap an angle into (-180, 180] so the stored rotation stays tidy. */
export function normalizeRotation(degrees: number): number {
  const wrapped = ((((degrees + 180) % 360) + 360) % 360) - 180
  return wrapped === -180 ? 180 : Math.round(wrapped * 10) / 10
}

const STAMP_ROTATIONS = [-7, 5, -3, 8, -5, 3, -9, 6]

/** Where a stamp picked from the rail lands: a cascade so picks don't stack. */
const STAMP_SPOTS = [
  { x: 0.82, y: 0.2 },
  { x: 0.18, y: 0.34 },
  { x: 0.76, y: 0.5 },
  { x: 0.24, y: 0.64 },
  { x: 0.7, y: 0.8 },
] as const

/** Default landing point for the next stamp, wrapping through the spots. */
export function defaultStampPoint(index: number): { x: number; y: number } {
  const spot = STAMP_SPOTS[index % STAMP_SPOTS.length] ?? STAMP_SPOTS[0]
  return { x: spot.x, y: spot.y }
}

export function inkStampCount(stamps: ReadonlyArray<StampPlacement>): number {
  return stamps.filter((stamp) => isInkStamp(stamp.stamp)).length
}

/** Whether one more stamp of this kind fits under the note's rules. */
export function canPlaceStamp(
  stamps: ReadonlyArray<StampPlacement>,
  stamp: StampId,
): boolean {
  if (stamps.length >= MAX_STAMPS) return false
  if (isInkStamp(stamp)) return inkStampCount(stamps) < MAX_FREE_STAMPS
  return true
}

export function createStampPlacement(
  stamp: StampId,
  x: number,
  y: number,
  index: number,
): StampPlacement {
  return {
    id: crypto.randomUUID(),
    stamp,
    x: clamp(x, 0.03, 0.97),
    y: clamp(y, 0.03, 0.97),
    r: STAMP_ROTATIONS[index % STAMP_ROTATIONS.length] ?? 0,
  }
}

/** Nudge a placed stamp; keeps it on the sheet. */
export function moveStampPlacement(
  stamps: ReadonlyArray<StampPlacement>,
  id: string,
  x: number,
  y: number,
): StampPlacement[] {
  return stamps.map((stamp) =>
    stamp.id === id
      ? { ...stamp, x: clamp(x, 0, 1), y: clamp(y, 0, 1) }
      : stamp,
  )
}

export function removeStampPlacement(
  stamps: ReadonlyArray<StampPlacement>,
  id: string,
): StampPlacement[] {
  return stamps.filter((stamp) => stamp.id !== id)
}

const PHOTO_SPOTS = [
  { x: 0.48, y: 0.36, w: 0.5, r: -4 },
  { x: 0.34, y: 0.58, w: 0.4, r: 5 },
  { x: 0.66, y: 0.52, w: 0.38, r: -7 },
] as const

export function createPhotoPlacement(
  id: string,
  aspect: number,
  index: number,
): PhotoPlacement {
  const spot = PHOTO_SPOTS[index % PHOTO_SPOTS.length] ?? PHOTO_SPOTS[0]
  return {
    id,
    ...spot,
    aspect: clamp(aspect, PHOTO_MIN_ASPECT, PHOTO_MAX_ASPECT),
  }
}

/** Applies a move/resize/tilt patch with every value held inside its limits. */
export function patchPhotoPlacement(
  photo: PhotoPlacement,
  patch: Partial<PhotoPlacement>,
): PhotoPlacement {
  return {
    ...photo,
    x: clamp(patch.x ?? photo.x, 0, 1),
    y: clamp(patch.y ?? photo.y, 0, 1),
    w: clamp(patch.w ?? photo.w, PHOTO_MIN_W, PHOTO_MAX_W),
    r: normalizeRotation(patch.r ?? photo.r),
  }
}

export function updatePhotoPlacement(
  photos: ReadonlyArray<PhotoPlacement>,
  id: string,
  patch: Partial<PhotoPlacement>,
): PhotoPlacement[] {
  return photos.map((photo) =>
    photo.id === id ? patchPhotoPlacement(photo, patch) : photo,
  )
}

export type LayerDirection = 'forward' | 'back'

/** Swaps a photo with its neighbour: later in the list means on top. */
export function movePhotoLayer(
  photos: ReadonlyArray<PhotoPlacement>,
  id: string,
  direction: LayerDirection,
): PhotoPlacement[] {
  const index = photos.findIndex((photo) => photo.id === id)
  const target = direction === 'forward' ? index + 1 : index - 1
  if (index < 0 || target < 0 || target >= photos.length) return [...photos]
  const next = [...photos]
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item)
  return next
}

export function removePhotoPlacement(
  photos: ReadonlyArray<PhotoPlacement>,
  id: string,
): PhotoPlacement[] {
  return photos.filter((photo) => photo.id !== id)
}

/** Drops photo bytes that have no placement left (or keeps only live ones). */
export function prunePhotoData(
  photoData: Readonly<Record<string, string>>,
  photos: ReadonlyArray<PhotoPlacement>,
): Record<string, string> {
  const live = new Set(photos.map((photo) => photo.id))
  const next: Record<string, string> = {}
  for (const [id, dataUrl] of Object.entries(photoData)) {
    if (live.has(id)) next[id] = dataUrl
  }
  return next
}

/** The photo bytes that travel with a sealed note, in placement order. */
export function giftPhotosForDraft(draft: Draft): PhotoUpload[] {
  const { photos } = draft.design
  if (!photos?.length || !draft.photoData) return []
  const result: PhotoUpload[] = []
  for (const photo of photos.slice(0, MAX_PHOTOS)) {
    const dataUrl = draft.photoData[photo.id]
    if (dataUrl) result.push({ id: photo.id, dataUrl })
  }
  return result
}
