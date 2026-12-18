import { describe, expect, it } from 'vitest'
import type { PhotoPlacement } from '@/lib/contracts'
import { PHOTO_MAX_W, PHOTO_MIN_W } from '@/lib/studio/decor'
import {
  movePhotoPatch,
  pinchPhotoWidth,
  pointDistance,
  radialPhotoPatch,
} from '@/lib/studio/photo-gesture'

const photo: PhotoPlacement = {
  id: '00000000-0000-4000-8000-000000000001',
  x: 0.5,
  y: 0.5,
  w: 0.4,
  r: 0,
  aspect: 1.5,
}

describe('two-finger pinch sizing', () => {
  it('scales width proportionally and clamps to the paper limits', () => {
    expect(pinchPhotoWidth(0.4, 40, 80)).toBeCloseTo(0.8)
    expect(pinchPhotoWidth(0.4, 80, 40)).toBeCloseTo(0.2)
    expect(pinchPhotoWidth(0.4, 40, 400)).toBe(PHOTO_MAX_W)
    expect(pinchPhotoWidth(0.4, 40, 1)).toBe(PHOTO_MIN_W)
    expect(pinchPhotoWidth(0.4, 0, 80)).toBe(0.4)
  })

  it('measures distance between two touch points', () => {
    expect(pointDistance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
    expect(pointDistance({ x: 2, y: 2 }, { x: 2, y: 2 })).toBe(0)
  })
})

describe('single-pointer photo patches', () => {
  it('moves in paper fractions and clamps to the edges', () => {
    expect(movePhotoPatch(photo, { width: 500, height: 400 }, 50, -40)).toEqual(
      { x: 0.6, y: 0.4 },
    )
    expect(
      movePhotoPatch(photo, { width: 500, height: 400 }, 900, -900),
    ).toEqual({ x: 1, y: 0 })
  })

  it('resizes from the corner by distance and rotates by angle', () => {
    const center = { x: 0, y: 0 }
    expect(
      radialPhotoPatch('resize', photo, center, { x: 0, y: 80 }, 40, 0),
    ).toEqual({ w: 0.8 })
    const rotated = radialPhotoPatch(
      'rotate',
      photo,
      center,
      { x: 40, y: 0 },
      40,
      -Math.PI / 2,
    )
    expect(rotated.r).toBeCloseTo(90)
  })
})
