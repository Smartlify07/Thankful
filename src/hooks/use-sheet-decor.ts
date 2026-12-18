import { useCallback, useEffect, useState } from 'react'
import type {
  GiftDesign,
  PhotoPlacement,
  StampPlacement,
} from '@/lib/contracts'
import type { Draft } from '@/lib/draft-schema'
import { MAX_PHOTO_DATA_URL, MAX_PHOTOS } from '@/lib/photos'
import {
  canPlaceStamp,
  createPhotoPlacement,
  createStampPlacement,
  inkStampCount,
  movePhotoLayer,
  moveStampPlacement,
  prunePhotoData,
  removePhotoPlacement,
  removeStampPlacement,
  updatePhotoPlacement,
} from '@/lib/studio/decor'
import type { LayerDirection } from '@/lib/studio/decor'
import { readPhotoFile } from '@/lib/studio/photo-file'
import { STAMP_LABELS } from '@/lib/stamps'
import type { StampId } from '@/lib/stamps'

type Args = {
  draft: Draft
  updateDesign: (change: (design: GiftDesign) => GiftDesign) => void
  updatePhotoData: (
    change: (data: Record<string, string>) => Record<string, string>,
  ) => void
}

function withStamps(design: GiftDesign, stamps: StampPlacement[]): GiftDesign {
  const next: GiftDesign = { ...design }
  if (stamps.length > 0) next.stamps = stamps
  else delete next.stamps
  return next
}

function withPhotos(design: GiftDesign, photos: PhotoPlacement[]): GiftDesign {
  const next: GiftDesign = { ...design }
  if (photos.length > 0) next.photos = photos
  else delete next.photos
  return next
}

/** Stamp + photo placement state for the composer sheet. */
export function useSheetDecor({ draft, updateDesign, updatePhotoData }: Args) {
  const [armedStamp, setArmedStamp] = useState<StampId | null>(null)
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)

  const stamps = draft.design.stamps ?? []
  const photos = draft.design.photos ?? []
  const photoData = draft.photoData ?? {}
  const inkCount = inkStampCount(stamps)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setArmedStamp(null)
        setSelectedPhotoId(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const writeStamps = useCallback(
    (next: StampPlacement[]) => updateDesign((d) => withStamps(d, next)),
    [updateDesign],
  )
  const writePhotos = useCallback(
    (next: PhotoPlacement[]) => updateDesign((d) => withPhotos(d, next)),
    [updateDesign],
  )

  const armStamp = useCallback(
    (stamp: StampId) => {
      setArmedStamp((current) => {
        if (current === stamp) return null
        return canPlaceStamp(stamps, stamp) ? stamp : current
      })
      setSelectedPhotoId(null)
    },
    [stamps],
  )

  /** Places the armed stamp at a 0–1 point on the sheet. True when placed. */
  const placeStampAt = useCallback(
    (point: { x: number; y: number }): boolean => {
      if (!armedStamp || !canPlaceStamp(stamps, armedStamp)) return false
      const placement = createStampPlacement(
        armedStamp,
        point.x,
        point.y,
        stamps.length,
      )
      writeStamps([...stamps, placement])
      setArmedStamp(null)
      setSelectedPhotoId(null)
      return true
    },
    [armedStamp, stamps, writeStamps],
  )

  const moveStamp = useCallback(
    (id: string, x: number, y: number) =>
      updateDesign((design) =>
        withStamps(design, moveStampPlacement(design.stamps ?? [], id, x, y)),
      ),
    [updateDesign],
  )

  const removeStamp = useCallback(
    (id: string) =>
      updateDesign((design) =>
        withStamps(design, removeStampPlacement(design.stamps ?? [], id)),
      ),
    [updateDesign],
  )

  const addPhotoFiles = useCallback(
    async (files: File[]) => {
      if (photoBusy || files.length === 0) return
      const remaining = MAX_PHOTOS - photos.length
      if (remaining <= 0) {
        setPhotoError(`Up to ${MAX_PHOTOS} photos on one note.`)
        return
      }
      setPhotoError(null)
      setPhotoBusy(true)
      try {
        if (files.length > remaining) {
          setPhotoError(
            `Up to ${MAX_PHOTOS} photos per note — extras were skipped.`,
          )
        }
        const results: Array<{ dataUrl: string; aspect: number }> = []
        for (const file of files.slice(0, remaining)) {
          try {
            results.push(await readPhotoFile(file, MAX_PHOTO_DATA_URL))
          } catch {
            setPhotoError('Couldn’t read that photo. Try a JPEG or PNG.')
          }
        }
        if (results.length === 0) return
        const layouts = results.map((result, index) =>
          createPhotoPlacement(
            crypto.randomUUID(),
            result.aspect,
            photos.length + index,
          ),
        )
        const batch: Record<string, string> = {}
        results.forEach((result, index) => {
          batch[layouts[index].id] = result.dataUrl
        })
        writePhotos([...photos, ...layouts].slice(0, MAX_PHOTOS))
        updatePhotoData((previous) => ({ ...previous, ...batch }))
        setSelectedPhotoId(layouts.at(-1)?.id ?? null)
        setArmedStamp(null)
      } finally {
        setPhotoBusy(false)
      }
    },
    [photoBusy, photos, updatePhotoData, writePhotos],
  )

  const updatePhoto = useCallback(
    (id: string, patch: Partial<PhotoPlacement>) =>
      updateDesign((design) =>
        withPhotos(
          design,
          updatePhotoPlacement(design.photos ?? [], id, patch),
        ),
      ),
    [updateDesign],
  )

  const reorderPhoto = useCallback(
    (id: string, direction: LayerDirection) =>
      writePhotos(movePhotoLayer(photos, id, direction)),
    [photos, writePhotos],
  )

  const removePhoto = useCallback(
    (id: string) => {
      const nextPhotos = removePhotoPlacement(photos, id)
      writePhotos(nextPhotos)
      updatePhotoData((previous) => prunePhotoData(previous, nextPhotos))
      if (selectedPhotoId === id) setSelectedPhotoId(null)
    },
    [photos, selectedPhotoId, updatePhotoData, writePhotos],
  )

  return {
    stamps,
    photos,
    photoData,
    inkCount,
    armedStamp,
    armedLabel: armedStamp ? STAMP_LABELS[armedStamp] : null,
    selectedPhotoId,
    photoError,
    photoBusy,
    armStamp,
    placeStampAt,
    moveStamp,
    removeStamp,
    addPhotoFiles,
    selectPhoto: setSelectedPhotoId,
    updatePhoto,
    reorderPhoto,
    removePhoto,
  }
}

export type SheetDecor = ReturnType<typeof useSheetDecor>
