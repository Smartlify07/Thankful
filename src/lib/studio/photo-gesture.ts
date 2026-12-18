import type { PhotoPlacement } from '@/lib/contracts'
import { clamp, normalizeRotation, PHOTO_MAX_W, PHOTO_MIN_W } from './decor'

export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
export type PhotoPatch = Partial<PhotoPlacement>

/** Proportional width from a two-finger pinch (or handle drag) distance ratio. */
export function pinchPhotoWidth(
  startWidth: number,
  startDistance: number,
  distance: number,
): number {
  const ratio = startDistance <= 0 ? 1 : distance / startDistance
  return clamp(startWidth * ratio, PHOTO_MIN_W, PHOTO_MAX_W)
}

export function pointDistance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** Single-pointer drag translated into paper fractions. */
export function movePhotoPatch(
  start: PhotoPlacement,
  size: Size,
  deltaX: number,
  deltaY: number,
): PhotoPatch {
  return {
    x: clamp(start.x + deltaX / size.width, 0, 1),
    y: clamp(start.y + deltaY / size.height, 0, 1),
  }
}

/** Corner-handle resize or top-handle tilt around the photo's centre. */
export function radialPhotoPatch(
  kind: 'resize' | 'rotate',
  start: PhotoPlacement,
  center: Point,
  point: Point,
  startDistance: number,
  startAngle: number,
): PhotoPatch {
  const dx = point.x - center.x
  const dy = point.y - center.y
  if (kind === 'resize') {
    return {
      w: pinchPhotoWidth(start.w, startDistance, Math.hypot(dx, dy)),
    }
  }
  const angle = Math.atan2(dy, dx)
  return {
    r: normalizeRotation(start.r + ((angle - startAngle) * 180) / Math.PI),
  }
}
