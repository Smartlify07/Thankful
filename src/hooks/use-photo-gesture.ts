import { useCallback } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { PhotoPlacement } from '@/lib/contracts'

type GestureKind = 'move' | 'resize' | 'rotate'

type GestureStart = {
  kind: GestureKind
  pointerX: number
  pointerY: number
  startPhoto: PhotoPlacement
  rect: DOMRect
  centerX: number
  centerY: number
  startDistance: number
  startAngle: number
}

/**
 * Drag, corner-resize and tilt for one photo on the sheet. Resize follows
 * the pointer's distance from the photo centre so proportions never change.
 */
export function usePhotoGesture(
  photo: PhotoPlacement,
  onChange: (patch: Partial<PhotoPlacement>) => void,
) {
  const begin = useCallback(
    (kind: GestureKind, event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      event.preventDefault()
      event.stopPropagation()
      const target = event.currentTarget
      const face = target.closest('[data-paper-face]')
      if (!face) return
      const rect = face.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

      const centerX = rect.left + photo.x * rect.width
      const centerY = rect.top + photo.y * rect.height
      const dx0 = event.clientX - centerX
      const dy0 = event.clientY - centerY
      const start: GestureStart = {
        kind,
        pointerX: event.clientX,
        pointerY: event.clientY,
        startPhoto: { ...photo },
        rect,
        centerX,
        centerY,
        startDistance: Math.max(1, Math.hypot(dx0, dy0)),
        startAngle: Math.atan2(dy0, dx0),
      }

      const onMove = (moveEvent: PointerEvent) => {
        const { startPhoto } = start
        if (kind === 'move') {
          onChange({
            x: startPhoto.x + (moveEvent.clientX - start.pointerX) / rect.width,
            y:
              startPhoto.y + (moveEvent.clientY - start.pointerY) / rect.height,
          })
          return
        }
        const dx = moveEvent.clientX - start.centerX
        const dy = moveEvent.clientY - start.centerY
        if (kind === 'resize') {
          const distance = Math.hypot(dx, dy)
          onChange({ w: (startPhoto.w * distance) / start.startDistance })
          return
        }
        const angle = Math.atan2(dy, dx)
        const delta = ((angle - start.startAngle) * 180) / Math.PI
        onChange({ r: startPhoto.r + delta })
      }

      const finish = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', finish)
        window.removeEventListener('pointercancel', finish)
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', finish)
      window.addEventListener('pointercancel', finish)
    },
    [onChange, photo],
  )

  return {
    startMove: (event: ReactPointerEvent<HTMLElement>) => begin('move', event),
    startResize: (event: ReactPointerEvent<HTMLElement>) =>
      begin('resize', event),
    startRotate: (event: ReactPointerEvent<HTMLElement>) =>
      begin('rotate', event),
  }
}
