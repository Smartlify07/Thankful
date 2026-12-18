import type { ReactNode } from 'react'
import {
  INK,
  STICK_OUTLINE,
  STICK_PAPER,
  STROKE,
} from '@/components/studio/sticker-style'
import type { StickerName } from '@/components/studio/stickers'

/** 48-grid marks for the eight occasion stickers (the runtime has its own 44-grid set). */
export const OCCASION_STICKER_MARKS: Partial<Record<StickerName, ReactNode>> = {
  cake: (
    <>
      <path {...STROKE} d="M19 17.6v5.2M24 16.2v6.6M29 17.6v5.2" />
      <circle cx="19" cy="14.8" r="1.7" fill="var(--coral)" stroke={INK} strokeWidth="2" />
      <circle cx="24" cy="13.2" r="1.7" fill="var(--coral)" stroke={INK} strokeWidth="2" />
      <circle cx="29" cy="14.8" r="1.7" fill="var(--coral)" stroke={INK} strokeWidth="2" />
      <rect x="14" y="24.6" width="20" height="11.4" rx="2.2" fill={STICK_PAPER} {...STICK_OUTLINE} />
      <path
        d="M14 24.6h20v3.4c-1.7 0-1.7 2.2-3.3 2.2s-1.7-2.2-3.3-2.2-1.7 2.2-3.4 2.2-1.7-2.2-3.3-2.2-1.7 2.2-3.4 2.2-1.6-2.2-3.3-2.2z"
        fill="var(--coral)"
        {...STICK_OUTLINE}
      />
    </>
  ),
  balloon: (
    <>
      <path
        d="M24 9.5c5.6 0 9.2 4 9.2 9.2 0 5.6-4.7 10.3-9.2 10.3s-9.2-4.7-9.2-10.3c0-5.2 3.6-9.2 9.2-9.2z"
        fill={STICK_PAPER}
        {...STICK_OUTLINE}
      />
      <path d="M22.3 28.6h3.4L24 31.4z" fill={INK} />
      <path {...STROKE} d="M24 31.6c-1.7 2.6 1.7 3.9 0 6.6" />
      <path {...STROKE} strokeWidth="2.2" d="M20.3 14.8c-1.3.9-2.2 2-2.5 3.4" />
    </>
  ),
  candle: (
    <>
      <path
        d="M24 7.2c1.8 2.3 2.7 3.6 2.7 4.9a2.7 2.7 0 0 1-5.4 0c0-1.3.9-2.6 2.7-4.9z"
        fill="var(--coral)"
        {...STICK_OUTLINE}
      />
      <path {...STROKE} d="M24 14.4v2.8" />
      <rect x="19.6" y="17.2" width="8.8" height="19.8" rx="1.8" fill={STICK_PAPER} {...STICK_OUTLINE} />
      <path {...STROKE} strokeWidth="2.2" d="M19.6 24.4h8.8M19.6 30h8.8" />
    </>
  ),
  rings: (
    <>
      <g {...STROKE}>
        <circle cx="19.7" cy="24.6" r="6.9" />
        <circle cx="28.3" cy="24.6" r="6.9" />
      </g>
      <path d="M24 9.6l1 2.3 2.3 1-2.3 1-1 2.3-1-2.3-2.3-1 2.3-1z" fill={INK} />
    </>
  ),
  cap: (
    <>
      <path d="M24 14.6 39 21.5l-15 6.9-15-6.9z" fill={INK} />
      <path
        {...STROKE}
        d="M15.7 24v4.8c0 2 3.7 3.8 8.3 3.8s8.3-1.8 8.3-3.8V24M35.6 23v6.6"
      />
      <circle cx="35.6" cy="31.6" r="1.8" fill={INK} />
    </>
  ),
  scroll: (
    <>
      <rect x="12.6" y="16.4" width="22.8" height="14.8" rx="2.2" fill={STICK_PAPER} {...STICK_OUTLINE} />
      <rect x="10.4" y="14.6" width="4.8" height="18.4" rx="2.4" fill={STICK_PAPER} {...STICK_OUTLINE} />
      <rect x="32.8" y="14.6" width="4.8" height="18.4" rx="2.4" fill={STICK_PAPER} {...STICK_OUTLINE} />
      <path {...STROKE} strokeWidth="2.2" d="M18 21h12M18 24.6h8" />
      <path d="M24 31v5.6l2.6-1.8 2.6 1.8V31z" fill="var(--coral)" {...STICK_OUTLINE} />
    </>
  ),
  pram: (
    <>
      <path d="M15.8 22.4c0-4.3 3.5-7.8 7.8-7.8h5.4v7.8z" fill="var(--sky)" {...STICK_OUTLINE} />
      <path
        d="M11.2 22.4h17.6c4.3 0 7.8 3.3 8.2 7.6H16c-2.8 0-4.8-3.7-4.8-7.6z"
        fill={STICK_PAPER}
        {...STICK_OUTLINE}
      />
      <circle {...STROKE} cx="20.6" cy="35.4" r="3.4" />
      <path {...STROKE} d="M34.2 23.2l3-5.4h2.6" />
    </>
  ),
  cloud: (
    <>
      <path
        d="M15.2 31.8a5 5 0 0 1-.6-10 7 7 0 0 1 13.6-2.2 5.7 5.7 0 0 1 4.7 12.2z"
        fill={STICK_PAPER}
        {...STICK_OUTLINE}
      />
      <path {...STROKE} strokeWidth="2.2" d="M18 35.4v2.2M24 35.4v2.2M30 35.4v2.2" />
    </>
  ),
}
