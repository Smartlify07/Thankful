import type { MouseEvent, RefObject } from 'react'

type Args = {
  bodyRef: RefObject<HTMLTextAreaElement | null>
  onEmptyPaperClick?: () => void
}

/**
 * One click handler for the whole sheet: decor UI keeps its own clicks,
 * otherwise the caret jumps to the end of the note and the paper behaves
 * like paper.
 */
export function usePaperClick({ bodyRef, onEmptyPaperClick }: Args) {
  return (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target
    if (target instanceof Element && target.closest('[data-decor-ui]')) return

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
