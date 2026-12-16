import type { ReactNode } from 'react'

export const STICKER_NAMES = [
  'smiley',
  'bolt',
  'heart',
  'flower',
  'star',
  'leaf',
  'moon',
  'gift',
] as const

export type StickerName = (typeof STICKER_NAMES)[number]

export const STICKER_COLORS = {
  coral: 'var(--coral)',
  butter: 'var(--butter)',
  mint: 'var(--mint)',
  sky: 'var(--sky)',
  cobalt: 'var(--cobalt)',
  paper: 'var(--paper)',
} as const

export type StickerColor = keyof typeof STICKER_COLORS

export const STICKER_DEFAULT_COLORS: Record<StickerName, StickerColor> = {
  smiley: 'coral',
  bolt: 'butter',
  heart: 'sky',
  flower: 'mint',
  star: 'butter',
  leaf: 'mint',
  moon: 'sky',
  gift: 'coral',
}

const INK = 'var(--ink)'

const STROKE = {
  fill: 'none',
  stroke: INK,
  strokeWidth: 3,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

const STICKER_MARKS: Record<StickerName, ReactNode> = {
  smiley: (
    <g {...STROKE}>
      <circle cx="24" cy="24" r="12.5" />
      <path d="M18.5 26.5c1.6 2.6 3.4 3.9 5.5 3.9s3.9-1.3 5.5-3.9" />
      <circle cx="19" cy="21" r="1.5" fill={INK} stroke="none" />
      <circle cx="29" cy="21" r="1.5" fill={INK} stroke="none" />
    </g>
  ),
  bolt: <path fill={INK} d="M25 9L14 26h7.5L19.5 39 34 21h-8.5z" />,
  heart: (
    <path
      fill={INK}
      d="M24 37.5s-13-7.6-13-16.4C11 15.9 15 12.5 19.4 12.5c2.4 0 4.2 1.2 4.6 3 .4-1.8 2.2-3 4.6-3C33 12.5 37 15.9 37 21.1 37 29.9 24 37.5 24 37.5z"
    />
  ),
  flower: (
    <g {...STROKE}>
      <circle cx="24" cy="24" r="4.2" />
      <path d="M24 19.4c-2-6 .4-9.4 3.2-9.4 3 0 3.6 4 .6 8.6M28.6 24c6-2 9.4.4 9.4 3.2 0 3-4 3.6-8.6.6M24 28.6c2 6-.4 9.4-3.2 9.4-3 0-3.6-4-.6-8.6M19.4 24c-6 2-9.4-.4-9.4-3.2 0-3 4-3.6 8.6-.6" />
    </g>
  ),
  star: (
    <path
      fill={INK}
      d="M24 8.5l4.4 9.5 10.4 1.5-7.5 6.9 1.9 10.1L24 31.7l-9.2 4.8 1.9-10.1-7.5-6.9 10.4-1.5z"
    />
  ),
  leaf: (
    <g {...STROKE}>
      <path d="M12 36C12 20 22 12 36 12c0 14-8 24-24 24z" />
      <path d="M14 34L32 16" />
    </g>
  ),
  moon: <path fill={INK} d="M29 9a14 14 0 1 0 9 24A16 16 0 0 1 29 9z" />,
  gift: (
    <g {...STROKE}>
      <rect x="14" y="21" width="20" height="15" rx="2.5" />
      <rect x="11.5" y="15.5" width="25" height="6" rx="2" />
      <path d="M24 16v19.5" />
      <path d="M24 15.5c-2.4-4.3-6.8-4.2-6.8-1.3 0 1.5 2 1.5 6.8 1.3zM24 15.5c2.4-4.3 6.8-4.2 6.8-1.3 0 1.5-2 1.5-6.8 1.3z" />
    </g>
  ),
}

export function StickerMark({ name }: { name: StickerName }) {
  return <>{STICKER_MARKS[name]}</>
}
