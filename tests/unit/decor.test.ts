import { describe, expect, it } from 'vitest'
import type { PhotoPlacement, StampPlacement } from '@/lib/contracts'
import { createEmptyDraft } from '@/lib/draft-schema'
import {
  canPlaceStamp,
  createPhotoPlacement,
  createStampPlacement,
  defaultStampPoint,
  giftPhotosForDraft,
  movePhotoLayer,
  moveStampPlacement,
  normalizeRotation,
  patchPhotoPlacement,
  prunePhotoData,
  removePhotoPlacement,
  removeStampPlacement,
} from '@/lib/studio/decor'
import { STAMP_LABELS } from '@/lib/stamps'

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const photoData = 'data:image/jpeg;base64,AAAA'

function stamp(n: number, kind: StampPlacement['stamp']): StampPlacement {
  return { id: uuid(n), stamp: kind, x: 0.5, y: 0.5, r: 0 }
}

function photo(n: number): PhotoPlacement {
  return { id: uuid(n), x: 0.5, y: 0.5, w: 0.4, r: 0, aspect: 1.5 }
}

describe('stamp placement helpers', () => {
  it('creates a placement with clamped position and varied tilt', () => {
    const first = createStampPlacement('heart', 0.01, 1.4, 0)
    expect(first.x).toBeCloseTo(0.03)
    expect(first.y).toBeCloseTo(0.97)
    expect(first.r).toBe(-7)
    expect(first.id).toMatch(/^[0-9a-f-]{36}$/)
    const second = createStampPlacement('heart', 0.5, 0.5, 1)
    expect(second.r).toBe(5)
    for (const id of Object.keys(STAMP_LABELS)) {
      expect(id.length).toBeGreaterThan(0)
    }
  })

  it('allows any stamp kind up to the total cap of 24', () => {
    const ink = [stamp(1, 'heart'), stamp(2, 'star'), stamp(3, 'flower')]
    expect(canPlaceStamp(ink)).toBe(true)
    expect(canPlaceStamp([])).toBe(true)

    const full = Array.from({ length: 24 }, (_, i) => stamp(i + 10, 'wax-star'))
    expect(canPlaceStamp(full)).toBe(false)
    expect(canPlaceStamp(full.slice(0, 23))).toBe(true)
    const mixed = Array.from({ length: 23 }, (_, i) =>
      stamp(i + 1, i % 2 ? 'heart' : 'wax-star'),
    )
    expect(canPlaceStamp(mixed)).toBe(true)
  })

  it('cascades default stamp spots and wraps', () => {
    expect(defaultStampPoint(0)).toEqual({ x: 0.82, y: 0.2 })
    expect(defaultStampPoint(5)).toEqual(defaultStampPoint(0))
    expect(defaultStampPoint(6)).toEqual(defaultStampPoint(1))
    for (let i = 0; i < 5; i += 1) {
      const point = defaultStampPoint(i)
      expect(point.x).toBeGreaterThanOrEqual(0.03)
      expect(point.x).toBeLessThanOrEqual(0.97)
      expect(point.y).toBeGreaterThanOrEqual(0.03)
      expect(point.y).toBeLessThanOrEqual(0.97)
    }
  })

  it('moves within the sheet and removes by id', () => {
    const stamps = [stamp(1, 'heart'), stamp(2, 'star')]
    const moved = moveStampPlacement(stamps, stamps[0].id, -2, 3)
    expect(moved[0]).toMatchObject({ x: 0, y: 1 })
    expect(moved[1]).toEqual(stamps[1])
    expect(removeStampPlacement(stamps, stamps[1].id)).toEqual([stamps[0]])
  })
})

describe('photo placement helpers', () => {
  it('creates default photo spots clamped to the paper', () => {
    const first = createPhotoPlacement(uuid(1), 1.5, 0)
    expect(first).toMatchObject({
      x: 0.48,
      y: 0.36,
      w: 0.5,
      r: -4,
      aspect: 1.5,
    })
    expect(createPhotoPlacement(uuid(2), 99, 1).aspect).toBe(5)
    expect(createPhotoPlacement(uuid(3), 0.01, 2).aspect).toBe(0.2)
  })

  it('clamps move, resize and tilt patches while keeping proportions', () => {
    const original = photo(1)
    const patched = patchPhotoPlacement(original, {
      x: 4,
      y: -1,
      w: 0.01,
      r: 190,
    })
    expect(patched).toMatchObject({ x: 1, y: 0, w: 0.12, aspect: 1.5 })
    expect(patched.r).toBe(-170)
    expect(normalizeRotation(180)).toBe(180)
    expect(normalizeRotation(-540)).toBe(180)
    expect(normalizeRotation(359.94)).toBe(-0.1)
  })

  it('swaps layers, removes photos and prunes orphaned bytes', () => {
    const photos = [photo(1), photo(2), photo(3)]
    expect(
      movePhotoLayer(photos, photos[0].id, 'forward').map((p) => p.id),
    ).toEqual([uuid(2), uuid(1), uuid(3)])
    expect(
      movePhotoLayer(photos, photos[2].id, 'back').map((p) => p.id),
    ).toEqual([uuid(1), uuid(3), uuid(2)])
    expect(movePhotoLayer(photos, photos[0].id, 'back')).toEqual(photos)
    expect(movePhotoLayer(photos, photos[2].id, 'forward')).toEqual(photos)
    expect(removePhotoPlacement(photos, photos[1].id).map((p) => p.id)).toEqual(
      [uuid(1), uuid(3)],
    )
    expect(
      prunePhotoData(
        { [uuid(1)]: photoData, [uuid(2)]: photoData, orphan: photoData },
        [photos[0], photos[2]],
      ),
    ).toEqual({ [uuid(1)]: photoData })
  })
})

describe('giftPhotosForDraft', () => {
  it('returns bytes in placement order and skips photos without data', () => {
    const draft = createEmptyDraft()
    const p1 = photo(1)
    const p2 = photo(2)
    const p3 = photo(3)
    draft.design = { sheet: 'taped', stickers: [], photos: [p2, p1, p3] }
    draft.photoData = { [p1.id]: photoData, [p2.id]: photoData }
    expect(giftPhotosForDraft(draft)).toEqual([
      { id: p2.id, dataUrl: photoData },
      { id: p1.id, dataUrl: photoData },
    ])
    draft.photoData = {}
    expect(giftPhotosForDraft(draft)).toEqual([])
  })
})
