import { useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { StampPlacement } from '@/lib/contracts'
import { clamp } from '@/lib/studio/decor'

type DragState = {
  pointerX: number
  pointerY: number
  startX: number
  startY: number
  rect: DOMRect
}

/**
 * Pointer drag for a placed stamp: nudging moves it inside the sheet, a
 * simple tap (under 4px of travel) removes it.
 */
export function useStampDrag(
  placement: StampPlacement,
  onMove: (id: string, x: number, y: number) => void,
  onRemove: (id: string) => void,
) {
  const dragRef = useRef<DragState | null>(null)
  const movedRef = useRef(false)

  return (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const face = event.currentTarget.closest('[data-paper-face]')
    if (!face) return
    const rect = face.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    movedRef.current = false
    dragRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: placement.x,
      startY: placement.y,
      rect,
    }

    const handleMove = (moveEvent: PointerEvent) => {
      const state = dragRef.current
      if (!state) return
      const dx = moveEvent.clientX - state.pointerX
      const dy = moveEvent.clientY - state.pointerY
      if (!movedRef.current && Math.hypot(dx, dy) < 4) return
      movedRef.current = true
      onMove(
        placement.id,
        clamp(state.startX + dx / state.rect.width, 0, 1),
        clamp(state.startY + dy / state.rect.height, 0, 1),
      )
    }
    const finish = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
      dragRef.current = null
      if (!movedRef.current) onRemove(placement.id)
    }
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
  }
}
