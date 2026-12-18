import type { StickerId } from './types'

/**
 * Die-cut stickers: 44×44 viewBox, a filled backer shape with a 3px ink
 * outline and an ink "mark" drawn on top. Colours come from the Paper Arcade
 * palette (coral, butter, mint, sky). The ink stroke and hard drop shadow are
 * applied in CSS (`scene.css`), so the markup stays small and themeable.
 */
const STICKER_INNER: Record<StickerId, string> = {
  // coral circle + winking smiley face
  smiley:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FF5A4A"/>' +
    '<g class="mark"><circle cx="22" cy="22" r="11.5"/>' +
    '<path d="M17.2 24.4c1.4 2.5 3.2 3.8 4.8 3.8s3.4-1.3 4.8-3.8"/>' +
    '<circle class="ink" cx="17.8" cy="18.6" r="1.4"/>' +
    '<circle class="ink" cx="26.2" cy="18.6" r="1.4"/></g>',
  // mint circle + ink lightning bolt
  bolt:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#74E0B5"/>' +
    '<path class="ink" d="M25.4 8.2 13.4 24.2h7.9L19.2 35.8 31.4 18.4h-8z"/>',
  // sky circle + ink heart
  heart:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#62C8FF"/>' +
    '<path class="ink" d="M22 34.4S11.2 27.8 11.2 20.4c0-4.4 3.3-7 6.8-7 1.8 0 3.2.8 4 2.3.8-1.5 2.2-2.3 4-2.3 3.5 0 6.8 2.6 6.8 7 0 7.4-10.8 14-10.8 14z"/>',
  // butter circle + outlined flower
  flower:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FFD34E"/>' +
    '<g class="mark"><circle cx="22" cy="22" r="3.8"/>' +
    '<path d="M22 18.2c-2.2-5.4.2-8.8 3-8.8 3 0 3.5 3.8.7 8.4M25.8 22c5.4-2.2 8.8.2 8.8 3 0 3-3.8 3.5-8.4.7M22 25.8c2.2 5.4-.2 8.8-3 8.8-3 0-3.5-3.8-.7-8.4M18.2 22c-5.4 2.2-8.8-.2-8.8-3 0-3 3.8-3.5 8.4-.7"/></g>',
  // coral star-shaped cut + small ink star
  star:
    '<path class="bg" d="M22 3.4l5 12.9 13.8 1.1-10.5 9 3.2 13.5L22 32.9l-11.5 7 3.2-13.5-10.5-9 13.8-1.1z" fill="#FF5A4A"/>' +
    '<path class="mark mark-thin" d="M22 15.4l2.1 4.4 4.8.6-3.5 3.3.9 4.8-4.3-2.5-4.3 2.5.9-4.8-3.5-3.3 4.8-.6z"/>',
  // mint circle + outlined leaf
  leaf:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#74E0B5"/>' +
    '<g class="mark"><path d="M12.4 31.6C12.4 19.4 19.6 12.4 31.6 12.4c0 12.2-7 19.2-19.2 19.2z"/>' +
    '<path d="M14.4 29.6 27.6 16.4"/></g>',
  // sky circle + ink crescent moon and two tiny stars
  moon:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#62C8FF"/>' +
    '<path class="ink" d="M26.5 8.4a12.6 12.6 0 1 0 8.1 21.6A14.4 14.4 0 0 1 26.5 8.4z"/>' +
    '<circle class="ink" cx="29.6" cy="14.8" r="1.6"/>' +
    '<circle class="ink" cx="34" cy="20.6" r="1.1"/>',
  // butter circle + coral mini gift with ink ribbon and bow
  gift:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FFD34E"/>' +
    '<rect class="coral" x="13.4" y="20" width="17.2" height="12.6" rx="2"/>' +
    '<rect class="coral" x="11" y="15.6" width="22" height="5.8" rx="2"/>' +
    '<path class="mark" d="M22 15.8V32.4"/>' +
    '<path class="mark" d="M22 15.6c-1.6-4.4-7.2-4.8-7.2-1.6 0 2.4 3.6 2.2 7.2 1.6zm0 0c1.6-4.4 7.2-4.8 7.2-1.6 0 2.4-3.6 2.2-7.2 1.6z"/>',
  // butter circle + cream cake with coral icing and three candles
  cake:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FFD34E"/>' +
    '<rect class="cream" x="13" y="23" width="18" height="10" rx="2"/>' +
    '<path class="coral" d="M13 23h18v3.2c-1.5 0-1.5 2-3 2s-1.5-2-3-2-1.5 2-3 2-1.5-2-3-2-1.5 2-3 2-1.5-2-3-2z"/>' +
    '<path class="mark" d="M17 17.5v5M22 16.5v6M27 17.5v5"/>' +
    '<circle class="coral" cx="17" cy="14.8" r="1.5"/><circle class="coral" cx="22" cy="13.6" r="1.5"/>' +
    '<circle class="coral" cx="27" cy="14.8" r="1.5"/>',
  // coral circle + cream balloon on a string
  balloon:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FF5A4A"/>' +
    '<path class="cream" d="M22 9c5.2 0 8.6 3.8 8.6 8.6 0 5.2-4.4 9.6-8.6 9.6s-8.6-4.4-8.6-9.6C13.4 12.8 16.8 9 22 9z"/>' +
    '<path class="ink" d="M20.4 27h3.2L22 29.8z"/>' +
    '<path class="mark mark-thin" d="M22 30c-1.6 2.4 1.6 3.6 0 6.2M18.6 14.2c-1.2.8-2 1.9-2.3 3.2"/>',
  // butter circle + striped candle with a coral flame
  candle:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FFD34E"/>' +
    '<path class="coral" d="M22 6.4c1.7 2.1 2.5 3.3 2.5 4.5a2.5 2.5 0 0 1-5 0c0-1.2.8-2.4 2.5-4.5z"/>' +
    '<path class="mark" d="M22 13.2v2.6"/>' +
    '<rect class="cream" x="18" y="15.8" width="8" height="18.2" rx="1.6"/>' +
    '<path class="mark mark-thin" d="M18 22.4h8M18 27.6h8"/>',
  // sky circle + two interlocked rings and a sparkle
  rings:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#62C8FF"/>' +
    '<circle class="mark" cx="18.4" cy="23.4" r="6.4"/><circle class="mark" cx="25.6" cy="23.4" r="6.4"/>' +
    '<path class="ink" d="M22 9.2l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  // butter circle + ink mortarboard with a tassel
  cap:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FFD34E"/>' +
    '<path class="ink" d="M22 13.4 36 19.8l-14 6.4L8 19.8z"/>' +
    '<path class="mark" d="M14.8 22.4v4.2c0 1.9 3.2 3.4 7.2 3.4s7.2-1.5 7.2-3.4v-4.2M32.6 21.2v5.8"/>' +
    '<circle class="ink" cx="32.6" cy="28.6" r="1.6"/>',
  // mint circle + rolled certificate with a coral ribbon
  scroll:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#74E0B5"/>' +
    '<rect class="cream" x="11.4" y="14.6" width="21.2" height="14" rx="2"/>' +
    '<rect class="cream" x="9.4" y="13" width="4.4" height="17.2" rx="2.2"/>' +
    '<rect class="cream" x="30.2" y="13" width="4.4" height="17.2" rx="2.2"/>' +
    '<path class="mark mark-thin" d="M16.2 19.2h11.6M16.2 22.6h7.6"/>' +
    '<path class="coral" d="M22 28.4v5.4l2.4-1.7 2.4 1.7v-5.4z"/>',
  // butter circle + cream pram with a sky hood
  pram:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FFD34E"/>' +
    '<path class="sky" d="M14.8 20.4c0-4 3.3-7.2 7.3-7.2h5.1v7.2z"/>' +
    '<path class="cream" d="M10.6 20.4h16.4c4 0 7.2 3 7.6 7H14.8c-2.6 0-4.2-3.3-4.2-7z"/>' +
    '<circle class="mark" cx="19.2" cy="32.4" r="3.2"/>' +
    '<path class="mark" d="M31.6 21.4l3-5h2.2"/>',
  // sky circle + cream cloud with three drops
  cloud:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#62C8FF"/>' +
    '<path class="cream" d="M14 29.2a4.6 4.6 0 0 1-.6-9.2 6.4 6.4 0 0 1 12.5-2 5.2 5.2 0 0 1 4.3 11.2z"/>' +
    '<path class="mark mark-thin" d="M16.6 32.6v2M22 32.6v2M27.4 32.6v2"/>',
}

/** Inline SVG markup for one sticker. No external references, no ids. */
export function renderStickerSvg(id: StickerId): string {
  const table: Record<string, string | undefined> = STICKER_INNER
  const inner = table[String(id)]
  return (
    '<svg class="sticker-svg" viewBox="0 0 44 44" aria-hidden="true" focusable="false">' +
    (inner ?? STICKER_INNER.smiley) +
    '</svg>'
  )
}

export { STICKER_INNER }
