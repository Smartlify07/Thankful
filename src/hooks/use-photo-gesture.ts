import { useCallback, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { PhotoPlacement } from '@/lib/contracts'
import {
  movePhotoPatch,
  pinchPhotoWidth,
  pointDistance,
  radialPhotoPatch,
} from '@/lib/studio/photo-gesture'
import type { PhotoPatch, Point } from '@/lib/studio/photo-gesture'

type GestureKind = 'move' | 'resize' | 'rotate'

type GestureSession = {
  kind: GestureKind
  pointers: Map<number, Point>
  start: PhotoPlacement
  current: PhotoPlacement
  rect: DOMRect
  center: Point
  anchor: Point
  startDistance: number
  startAngle: number
  pinchStartDistance: number
  pinchStartWidth: number
}

/**
 * Drag, corner-resize, tilt and two-finger pinch-resize for one photo.
 * Two touch pointers on the photo scale it proportionally around its centre;
 * lifting one finger resumes dragging from where the photo now sits.
 */
export function usePhotoGesture(
  photo: PhotoPlacement,
  onChange: (patch: Partial<PhotoPlacement>) => void,
) {
  const sessionRef = useRef<GestureSession | null>(null)
  const photoRef = useRef(photo)
  photoRef.current = photo
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const begin = useCallback(
    (kind: GestureKind, event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      const active = sessionRef.current
      if (active) {
        // A second finger on the photo turns a drag into a pinch.
        if (
          active.kind === 'move' &&
          kind === 'move' &&
          !active.pointers.has(event.pointerId)
        ) {
          event.preventDefault()
          event.stopPropagation()
          if (active.pointers.size >= 2) return
          active.pointers.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
          })
          const [a, b] = [...active.pointers.values()]
          active.pinchStartDistance = Math.max(1, pointDistance(a, b))
          active.pinchStartWidth = active.current.w
        }
        return
      }
      event.preventDefault()
      event.stopPropagation()
      const face = event.currentTarget.closest('[data-paper-face]')
      if (!face) return
      const rect = face.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

      const start = { ...photoRef.current }
      const center = {
        x: rect.left + start.x * rect.width,
        y: rect.top + start.y * rect.height,
      }
      const anchor = { x: event.clientX, y: event.clientY }
      const dx = anchor.x - center.x
      const dy = anchor.y - center.y
      const session: GestureSession = {
        kind,
        pointers: new Map([[event.pointerId, { ...anchor }]]),
        start,
        current: { ...start },
        rect,
        center,
        anchor,
        startDistance: Math.max(1, Math.hypot(dx, dy)),
        startAngle: Math.atan2(dy, dx),
        pinchStartDistance: 1,
        pinchStartWidth: start.w,
      }
      sessionRef.current = session

      const emit = (patch: PhotoPatch) => {
        session.current = { ...session.current, ...patch }
        onChangeRef.current(patch)
      }

      const handleMove = (moveEvent: PointerEvent) => {
        if (sessionRef.current !== session) return
        const pointer = session.pointers.get(moveEvent.pointerId)
        if (!pointer) return
        pointer.x = moveEvent.clientX
        pointer.y = moveEvent.clientY

        if (kind === 'move') {
          if (session.pointers.size >= 2) {
            const [a, b] = [...session.pointers.values()]
            emit({
              w: pinchPhotoWidth(
                session.pinchStartWidth,
                session.pinchStartDistance,
                Math.max(1, pointDistance(a, b)),
              ),
            })
            return
          }
          emit(
            movePhotoPatch(
              session.start,
              rect,
              pointer.x - session.anchor.x,
              pointer.y - session.anchor.y,
            ),
          )
          return
        }
        emit(
          radialPhotoPatch(
            kind,
            session.start,
            session.center,
            pointer,
            session.startDistance,
            session.startAngle,
          ),
        )
      }

      const finish = (upEvent: PointerEvent) => {
        if (sessionRef.current !== session) return
        if (!session.pointers.delete(upEvent.pointerId)) return
        if (session.pointers.size === 0) {
          window.removeEventListener('pointermove', handleMove)
          window.removeEventListener('pointerup', finish)
          window.removeEventListener('pointercancel', finish)
          sessionRef.current = null
          return
        }
        // One finger lifted after a pinch: re-anchor the drag where it is now.
        const [remaining] = [...session.pointers.values()]
        if (kind === 'move') {
          session.start = { ...session.current }
          session.anchor = { x: remaining.x, y: remaining.y }
        }
      }

      window.addEventListener('pointermove', handleMove)
      window.addEventListener('pointerup', finish)
      window.addEventListener('pointercancel', finish)
    },
    [],
  )

  return {
    startMove: (event: ReactPointerEvent<HTMLElement>) => begin('move', event),
    startResize: (event: ReactPointerEvent<HTMLElement>) =>
      begin('resize', event),
    startRotate: (event: ReactPointerEvent<HTMLElement>) =>
      begin('rotate', event),
  }
}
