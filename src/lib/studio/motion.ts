/** Shared Paper Arcade motion values (mirrors DESIGN.md tokens). */
export const EASE_BOUNCE = 'cubic-bezier(0.34, 1.56, 0.64, 1)'
export const EASE_CRUMPLE = 'cubic-bezier(0.55, 0, 0.35, 1)'

/** Safe on the server (returns false when matchMedia is unavailable). */
export function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
