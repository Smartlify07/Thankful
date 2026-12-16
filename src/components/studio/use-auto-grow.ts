import { useCallback, useEffect, useRef } from 'react'

/**
 * Keeps a borderless textarea exactly as tall as its content.
 * Height is reset to auto before measuring so shrinking works too.
 */
export function useAutoGrow<T extends HTMLTextAreaElement>(value: string) {
  const ref = useRef<T>(null)

  const resize = useCallback(() => {
    const node = ref.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = `${node.scrollHeight}px`
  }, [])

  useEffect(() => {
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [value, resize])

  return { ref, resize }
}
