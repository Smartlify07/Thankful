import type {
  GiftPayload,
  GiftPhoto,
  PhotoPlacement,
  ResolvedGiftDesign,
  StampPlacement,
  StickerId,
} from './types'
import { MAX_STICKERS } from './types'
import { giftOccasionKit } from './occasions'
import { isLuxeStamp, renderStampSvg } from './stamps'
import { renderStickerSvg } from './stickers'

export type GiftRenderOptions = {
  /** The online /g page adds a way to send one back; offline files do not. */
  makeYourOwn?: boolean
}

/** Escapes a value for use in HTML text and double-quoted attributes. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Serialises the payload for an inline `<script type="application/json">`.
 * `<`, `>`, `&` and the JS line separators are unicode-escaped so the JSON can
 * never close the script tag or inject markup, while `JSON.parse` still
 * round-trips to the exact original value.
 */
export function serializePayload(payload: unknown): string {
  const json = JSON.stringify(payload ?? {}) || '{}'
  return json
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

/**
 * Splits a note body into lines. CRLF/CR are normalised to LF; leading and
 * trailing blank lines are dropped, inner blank lines are kept as spacers.
 */
export function bodyToLines(body: unknown): Array<string> {
  const normalized = (typeof body === 'string' ? body : '').replace(
    /\r\n?/g,
    '\n',
  )
  const lines = normalized.split('\n')
  while (lines.length > 0 && lines[0].trim() === '') lines.shift()
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop()
  return lines
}

/**
 * Renders a note body as paragraph elements: each newline-separated line is a
 * `<p class="sheet-p">`, blank lines become spacer paragraphs. Every line is
 * HTML-escaped; spaces are preserved in CSS with `white-space: pre-wrap`.
 */
export function renderBodyHtml(body: string): string {
  return bodyToLines(body)
    .map((line) =>
      line.trim() === ''
        ? '<p class="sheet-gap" aria-hidden="true"></p>'
        : `<p class="sheet-p">${escapeHtml(line)}</p>`,
    )
    .join('\n          ')
}

function renderStampsHtml(
  stamps: ReadonlyArray<StampPlacement>,
  date?: string,
): string {
  return stamps
    .map((stamp) => {
      const kind = isLuxeStamp(stamp.stamp) ? ' data-luxe="true"' : ''
      return (
        `<span class="sheet-stamp paper-stamp"${kind} aria-hidden="true" ` +
        `style="left:${pct(stamp.x)};top:${pct(stamp.y)};--r:${deg(stamp.r)}">` +
        `${renderStampSvg(stamp.stamp, date)}</span>`
      )
    })
    .join('\n        ')
}

function renderPhotosHtml(
  photos: ReadonlyArray<PhotoPlacement>,
  photoData: ReadonlyArray<GiftPhoto>,
): string {
  const dataById = new Map(photoData.map((photo) => [photo.id, photo.dataUrl]))
  const rendered: Array<string> = []
  for (const photo of photos) {
    const dataUrl = dataById.get(photo.id)
    if (!dataUrl) continue
    const number = rendered.length + 1
    const label = `Photo ${number}, tap to lift it aside to read underneath`
    rendered.push(
      `<button class="sheet-photo paper-photo" type="button" aria-pressed="false" ` +
        `aria-label="${escapeHtml(label)}" ` +
        `style="left:${pct(photo.x)};top:${pct(photo.y)};--w:${pct(photo.w)};--r:${deg(photo.r)}">` +
        `<span class="photo-print">` +
        '<span class="photo-print-tape" aria-hidden="true"></span>' +
        `<img src="${escapeHtml(dataUrl)}" alt="" style="aspect-ratio:${photo.aspect}" draggable="false">` +
        '</span></button>',
    )
  }
  return rendered.join('\n        ')
}

function pct(fraction: number): string {
  return `${Math.round(fraction * 10000) / 100}%`
}

function deg(degrees: number): string {
  return `${Math.round(degrees * 10) / 10}deg`
}

/** Sticker positions around the box: eight slots, each with its own home. */
export function renderStickersHtml(stickers: ReadonlyArray<StickerId>): string {
  return stickers
    .slice(0, MAX_STICKERS)
    .map((id, index) => {
      const slot = index + 1
      return (
        `<span class="sticker s${slot}"><span class="sticker-in">` +
        renderStickerSvg(id) +
        '</span></span>'
      )
    })
    .join('\n        ')
}

function renderBoxHtml(design: ResolvedGiftDesign): string {
  // The kit badge is a sticker on the box: outside the 3D faces so it stays
  // visible over the Three.js canvas too.
  const badge = design.occasion
    ? `<span class="face-badge">${renderStickerSvg(giftOccasionKit(design.occasion).badge)}</span>`
    : ''
  return (
    badge +
    '<span class="box-ground" aria-hidden="true"></span>' +
    '<span class="box-tilt" aria-hidden="true">' +
    '<span class="box">' +
    '<span class="face face-back"></span>' +
    '<span class="face face-left"></span>' +
    '<span class="face face-right"></span>' +
    '<span class="face face-bottom"><span class="ribbon-v"></span></span>' +
    '<span class="face face-front"><span class="ribbon-v"></span></span>' +
    '<span class="face face-inside"></span>' +
    '<span class="lid">' +
    '<span class="face face-top">' +
    '<span class="ribbon-h"></span><span class="ribbon-v"></span>' +
    '<svg class="bow-svg" viewBox="0 0 64 40" aria-hidden="true" focusable="false">' +
    '<path d="M32 20C24 4 4 6 8 20c-4 14 16 16 24 0z" fill="currentColor" stroke="#17141C" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M32 20c8-16 28-14 24 0 4 14-16 16-24 0z" fill="currentColor" stroke="#17141C" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="32" cy="20" r="6" fill="currentColor" stroke="#17141C" stroke-width="3"/>' +
    '</svg>' +
    '</span>' +
    '</span>' +
    '</span>' +
    '</span>'
  )
}

function renderStageHtml(
  payload: GiftPayload,
  design: ResolvedGiftDesign,
): string {
  const name = escapeHtml(payload.recipientName)
  return (
    '<div class="stage" id="gift-stage">\n' +
    `  <div class="to-name" aria-hidden="true"><span class="to-name-text">To ${name}</span></div>\n` +
    `  <div class="stickers" aria-hidden="true">\n        ${renderStickersHtml(design.stickers)}\n  </div>\n` +
    `  <button class="box-btn" id="gift-box" type="button" aria-label="Open your gift for ${name}">${renderBoxHtml(design)}<span class="box3d" id="gift-box-3d" aria-hidden="true"></span></button>\n` +
    '  <p class="hint" aria-hidden="true">Tap the box</p>\n' +
    '  <p class="lock" id="gift-lock" aria-hidden="true">' +
    '<svg class="lock-svg" viewBox="0 0 24 24">' +
    '<path d="M7 10.5V8a5 5 0 0 1 10 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
    '<rect x="4.6" y="10.5" width="14.8" height="10.2" rx="2.4" fill="currentColor"/>' +
    '</svg>' +
    '<span class="lock-eta" id="gift-lock-eta"></span>' +
    '<span class="lock-when" id="gift-lock-when"></span>' +
    '</p>\n' +
    '</div>'
  )
}

export function renderSheetHtml(
  payload: GiftPayload,
  design: ResolvedGiftDesign,
  options: GiftRenderOptions = {},
): string {
  const name = escapeHtml(payload.recipientName)
  const sender = payload.senderName.trim()
  const signature =
    sender.length > 0
      ? `<p class="sheet-sign paper-sign">— ${escapeHtml(sender)}</p>`
      : ''
  const bodyHtml = renderBodyHtml(payload.body)
  const stampsHtml = renderStampsHtml(design.stamps, payload.createdAt)
  const photosHtml = renderPhotosHtml(design.photos, payload.photos ?? [])
  const decorHtml = [stampsHtml, photosHtml].filter(Boolean).join('\n        ')
  const decor = decorHtml
    ? `\n        <div class="paper-decor">\n        ${decorHtml}\n        </div>`
    : ''
  const own = options.makeYourOwn
    ? '\n    <button class="sheet-own" id="gift-own" type="button">' +
      '<span class="sheet-own-mark" aria-hidden="true">P.S.</span>' +
      '<span>Send your own thank-you</span>' +
      '<span class="sheet-own-arrow" aria-hidden="true">→</span>' +
      '</button>'
    : ''

  return (
    '<section class="sheet-wrap" id="gift-sheet-wrap" aria-hidden="true" inert>\n' +
    '  <div class="sheet-rise">\n' +
    `    <div class="sheet-holder">\n` +
    `      <article class="sheet paper-face paper-ruled" id="gift-sheet" data-sheet="${design.sheet}" tabindex="-1">\n` +
    '        <span class="paper-tape" aria-hidden="true"></span>\n' +
    `        <h1 class="sheet-to paper-salutation">To ${name},</h1>\n` +
    `        <div class="sheet-body paper-body">\n          ${bodyHtml}\n        </div>\n` +
    '        <footer class="paper-footer">\n' +
    '          <p class="sheet-footer paper-meta">Sent with Thankful</p>\n' +
    `          ${signature}\n` +
    `        </footer>${decor}\n` +
    '      </article>\n' +
    '    </div>\n' +
    '    <button class="close-btn" id="gift-close" type="button">Close</button>' +
    own +
    '\n' +
    '  </div>\n' +
    '</section>'
  )
}

/** Full scene markup that lives inside `<div class="gift" id="gift">`. */
export function renderSceneHtml(
  payload: GiftPayload,
  design: ResolvedGiftDesign,
  options: GiftRenderOptions = {},
): string {
  return (
    renderStageHtml(payload, design) +
    '\n' +
    renderSheetHtml(payload, design, options) +
    '\n' +
    '<div class="confetti" id="gift-confetti" aria-hidden="true"></div>'
  )
}
