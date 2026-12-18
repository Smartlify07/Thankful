/** Shared stroke/fill values for the 48-grid React sticker marks. */
export const INK = 'var(--ink)'
export const STICK_PAPER = 'var(--paper)'

export const STROKE = {
  fill: 'none',
  stroke: INK,
  strokeWidth: 3,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export const STICK_OUTLINE = {
  stroke: INK,
  strokeWidth: 2.6,
  strokeLinejoin: 'round' as const,
}
