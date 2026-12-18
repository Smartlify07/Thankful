import type { MouseEvent, RefObject } from 'react'

export type PaperPoint = { x: number; y: number }

type Args = {
  faceRef: RefObject<HTMLDivElement | null>
  bodyRef: RefObject<HTMLTextAreaElement | null>
  armed: boolean
  onPaperPointClick?: (point: PaperPoint) => void
  onEmptyPaperClick?: () => void
}

/**
 * One click handler for the whole sheet: an armed stamp lands at the tap
 * point; otherwise the caret jumps to the end of the note.
 */
export function usePaperClick({
  faceRef,
  bodyRef,
  armed,
  onPaperPointClick,
  onEmptyPaperClick,
}: Args) {
  return (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target
    if (target instanceof Element && target.closest('[data-decor-ui]')) return

    if (armed) {
      const face = faceRef.current
      if (!face) return
      const rect = face.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      event.preventDefault()
      const clamp = (value: number) => Math.min(0.97, Math.max(0.03, value))
      onPaperPointClick?.({
        x: clamp((event.clientX - rect.left) / rect.width),
        y: clamp((event.clientY - rect.top) / rect.height),
      })
      return
    }

    onEmptyPaperClick?.()
    if (target instanceof HTMLTextAreaElement) return
    event.preventDefault()
    const node = bodyRef.current
    if (!node) return
    node.focus()
    const end = node.value.length
    node.setSelectionRange(end, end)
  }
}
