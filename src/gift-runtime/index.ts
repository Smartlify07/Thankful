import { GIFT_CSS, GIFT_FONTS_CSS, GIFT_JS } from './generated/runtime-bundle'
import { normalizeGiftPayload, resolveDesign } from './design'
import { escapeHtml, renderSceneHtml, serializePayload } from './template'
import type { GiftRenderOptions } from './template'
import type { GiftPayload } from './types'

/**
 * Strict CSP for the standalone gift document: no network of any kind, inline
 * styles/scripts only, data: fonts only.
 */
export const GIFT_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'"

/**
 * Uncompressed HTML budget for a generated gift file without photos (900 KB).
 * The Three.js box is the bulk of it; photos travel inline as data URLs on
 * top of this shell (up to three).
 */
export const GIFT_MAX_BYTES = 900_000

/**
 * Renders a complete, self-contained gift document (`<!doctype html>` string).
 * Pure: no DOM access, safe to call in Node, vitest, server functions or from
 * a download handler. The identical string is used for the offline `.html`
 * gift file and for the in-app `/g/$token` iframe (`srcdoc`).
 */
export function renderGiftHtml(
  input: GiftPayload,
  options: GiftRenderOptions = {},
): string {
  const payload = normalizeGiftPayload(input)
  const design = resolveDesign(payload.design)
  const occasionAttr = design.occasion
    ? ` data-occasion="${design.occasion}"`
    : ''

  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    '<meta name="theme-color" content="#2F55E8">',
    '<meta name="robots" content="noindex">',
    `<meta http-equiv="Content-Security-Policy" content="${GIFT_CSP}">`,
    `<title>A thank-you for ${escapeHtml(payload.recipientName)}</title>`,
    `<style>${GIFT_FONTS_CSS}${GIFT_CSS}</style>`,
    '</head>',
    '<body>',
    `<div class="gift" id="gift" data-state="closed"${occasionAttr}>`,
    renderSceneHtml(payload, design, options),
    `<script type="application/json" id="gift-payload">${serializePayload(payload)}</script>`,
    `<script>${GIFT_JS}</script>`,
    '</body>',
    '</html>',
  ].join('\n')
}

export { GIFT_CSS, GIFT_FONTS_CSS, GIFT_JS }
export {
  isSheetStyle,
  isStickerId,
  normalizeGiftPayload,
  resolveDesign,
} from './design'
export {
  bodyToLines,
  escapeHtml,
  renderBodyHtml,
  renderSheetHtml,
  renderStickersHtml,
  serializePayload,
} from './template'
export type { GiftRenderOptions } from './template'
export {
  DEFAULT_SHEET,
  DEFAULT_STICKERS,
  MAX_STICKERS,
  SHEET_STYLES,
  STICKER_IDS,
} from './types'
export {
  GIFT_OCCASION_IDS,
  PREMIUM_CONFETTI_COUNT,
  giftOccasionKit,
  isGiftOccasionId,
} from './occasions'
export {
  INK_STAMP_IDS,
  LUXE_STAMP_IDS,
  MAX_FREE_STAMPS,
  MAX_STAMPS,
  STAMP_IDS,
  isInkStamp,
  isLuxeStamp,
  isStampId,
  renderStampSvg,
  stampDateParts,
} from './stamps'
export { MAX_PHOTO_DATA_URL, MAX_PHOTOS, isGiftPhotoDataUrl } from './photos'
export type { GiftOccasionId, GiftOccasionKit } from './occasions'
export type { StampId } from './stamps'
export type {
  GiftDesign,
  GiftPayload,
  GiftPhoto,
  PhotoPlacement,
  ResolvedGiftDesign,
  SheetStyle,
  StampPlacement,
  StickerId,
} from './types'
