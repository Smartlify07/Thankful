/**
 * Stamp art for the Thankful runtime. Self-contained SVG with inline colours so
 * the composer and the gift sheet show the exact same mark. Keep ids in step
 * with `src/lib/stamps.ts` (a unit test compares them).
 */

export const INK_STAMP_IDS = [
  'smiley',
  'heart',
  'star',
  'flower',
  'thankyou',
  'bolt',
] as const

export const LUXE_STAMP_IDS = [
  'wax-heart',
  'wax-star',
  'foil-love',
  'postmark',
  'critter-postage',
] as const

export const STAMP_IDS = [...INK_STAMP_IDS, ...LUXE_STAMP_IDS] as const
export type StampId = (typeof STAMP_IDS)[number]

export const MAX_FREE_STAMPS = 3
export const MAX_STAMPS = 24

const INK_SET: ReadonlySet<string> = new Set<string>(INK_STAMP_IDS)
const LUXE_SET: ReadonlySet<string> = new Set<string>(LUXE_STAMP_IDS)
const STAMP_SET: ReadonlySet<string> = new Set<string>(STAMP_IDS)

export function isStampId(value: unknown): value is StampId {
  return typeof value === 'string' && STAMP_SET.has(value)
}

export function isInkStamp(value: unknown): boolean {
  return typeof value === 'string' && INK_SET.has(value)
}

export function isLuxeStamp(value: unknown): boolean {
  return typeof value === 'string' && LUXE_SET.has(value)
}

const MONTHS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
]

export function stampDateParts(date?: Date | string | null): {
  dateLine: string
  year: string
} {
  const parsed =
    date instanceof Date ? date : date ? new Date(date) : new Date()
  const safe = Number.isNaN(parsed.getTime()) ? new Date() : parsed
  return {
    dateLine: `${String(safe.getDate()).padStart(2, '0')} ${MONTHS[safe.getMonth()]}`,
    year: String(safe.getFullYear()),
  }
}

const WAX_BLOB =
  'M24 5.6c3.8 0 6.9 2.1 8.1 4.2 2.6-.5 6 .4 7.8 3.1 1.8 2.7 1.5 6 1.2 8.4 2.5 2.1 3.6 5.4 2.7 8.4-1 3.2-4 5-6.6 5.6.6 3.2-.6 6.9-3.4 8.5-2.9 1.7-6.2 1-8.7-.3-2.4 1.6-6 2.2-8.8.4-2.7-1.7-3.8-4.8-3.6-7.8-2.9-.9-5.6-3.4-6-6.7-.4-3.1 1-6 3-7.8-.7-2.9-.1-6.4 2.1-8.6 2.4-2.4 5.8-2.5 8.4-1.9 1.7-2.6 4.5-5.3 8.4-5.5z'

const HEART_PATH =
  'M24 31.2s-7.5-4.4-7.5-9.3c0-2.6 2-4.4 4.3-4.4 1.4 0 2.5.7 3.2 1.7.7-1 1.8-1.7 3.2-1.7 2.3 0 4.3 1.8 4.3 4.4 0 4.9-7.5 9.3-7.5 9.3z'

const STAR_PATH =
  'M24 13.6l3.2 6.8 7.5.9-5.5 5.2 1.5 7.4L24 30.3l-6.7 3.6 1.5-7.4-5.5-5.2 7.5-.9z'

const CRITTER_POSTAGE_ART =
  '<path d="M4 4H4.75q1.75 3.5 3.5 0H11.75q1.75 3.5 3.5 0H18.75q1.75 3.5 3.5 0H25.75q1.75 3.5 3.5 0H32.75q1.75 3.5 3.5 0H39.75q1.75 3.5 3.5 0H44V4.75q-3.5 1.75 0 3.5V11.75q-3.5 1.75 0 3.5V18.75q-3.5 1.75 0 3.5V25.75q-3.5 1.75 0 3.5V32.75q-3.5 1.75 0 3.5V39.75q-3.5 1.75 0 3.5V44H43.25q-1.75-3.5-3.5 0H36.25q-1.75-3.5-3.5 0H29.25q-1.75-3.5-3.5 0H22.25q-1.75-3.5-3.5 0H15.25q-1.75-3.5-3.5 0H8.25q-1.75-3.5-3.5 0H4V43.25q3.5-1.75 0-3.5V36.25q3.5-1.75 0-3.5V29.25q3.5-1.75 0-3.5V22.25q3.5-1.75 0-3.5V15.25q3.5-1.75 0-3.5V8.25q3.5-1.75 0-3.5Z" fill="#FFF7E8" stroke="#17141C" stroke-width="1.15" stroke-linejoin="round"/>' +
  '<rect x="7.4" y="7.4" width="33.2" height="33.2" rx=".8" fill="#FF5A4A"/>' +
  '<rect x="8.15" y="27.2" width="31.7" height="12.7" fill="#42131C"/>' +
  '<g fill="#FF5A4A">' +
  '<rect x="8.15" y="27.2" width="5.28" height="4.23"/>' +
  '<rect x="18.72" y="27.2" width="5.28" height="4.23"/>' +
  '<rect x="29.28" y="27.2" width="5.28" height="4.23"/>' +
  '<rect x="13.43" y="31.43" width="5.28" height="4.23"/>' +
  '<rect x="24" y="31.43" width="5.28" height="4.23"/>' +
  '<rect x="34.57" y="31.43" width="5.28" height="4.23"/>' +
  '<rect x="8.15" y="35.67" width="5.28" height="4.23"/>' +
  '<rect x="18.72" y="35.67" width="5.28" height="4.23"/>' +
  '<rect x="29.28" y="35.67" width="5.28" height="4.23"/>' +
  '</g>' +
  '<path d="M8.15 31.4L12.35 27.2M9.75 31.4L13.35 27.8M18.72 31.4L22.92 27.2M20.32 31.4L23.92 27.8M29.28 31.4L33.48 27.2M30.88 31.4L34.48 27.8M13.43 35.6L17.63 31.43M15.03 35.6L18.63 32.03M24 35.6L28.2 31.43M25.6 35.6L29.2 32.03M34.57 35.6L38.77 31.43M36.17 35.6L39.77 32.03M8.15 39.85L12.35 35.67M9.75 39.85L13.35 36.27M18.72 39.85L22.92 35.67M20.32 39.85L23.92 36.27M29.28 39.85L33.48 35.67M30.88 39.85L34.48 36.27" fill="none" stroke="#42131C" stroke-width=".55" opacity=".65"/>' +
  '<g fill="none" stroke="#17141C" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M22 21.9H14C11.2 21.9 9.9 20.4 9.9 18.1V15.9"/>' +
  '<path d="M14.3 21.9V14.2M18.7 21.9V15.2"/>' +
  '<path d="M26 21.9H34C36.8 21.9 38.1 20.4 38.1 18.1V15.9"/>' +
  '<path d="M33.7 21.9V14.2M29.3 21.9V15.2"/>' +
  '</g>' +
  '<g fill="none" stroke="#FFF3DD" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M22 21.9H14C11.2 21.9 9.9 20.4 9.9 18.1V15.9"/>' +
  '<path d="M14.3 21.9V14.2M18.7 21.9V15.2"/>' +
  '<path d="M26 21.9H34C36.8 21.9 38.1 20.4 38.1 18.1V15.9"/>' +
  '<path d="M33.7 21.9V14.2M29.3 21.9V15.2"/>' +
  '</g>' +
  '<path d="M18.2 23.8C14.8 22.4 11.1 22.8 9.4 24.4C10.4 26.6 13.8 27.5 18.8 26.7Z" fill="#F2B2A2" stroke="#4A1420" stroke-width="1.05" stroke-linejoin="round"/>' +
  '<path d="M29.8 23.8C33.2 22.4 36.9 22.8 38.6 24.4C37.6 26.6 34.2 27.5 29.2 26.7Z" fill="#F2B2A2" stroke="#4A1420" stroke-width="1.05" stroke-linejoin="round"/>' +
  '<path d="M17.9 23.8C19.3 21.4 28.7 21.4 30.1 23.8L32.2 30.6C34.2 33.5 34.6 37.5 33.1 39.9H14.9C13.4 37.5 13.8 33.5 15.8 30.6Z" fill="#F2B2A2" stroke="#42131C" stroke-width="1.15" stroke-linejoin="round"/>' +
  '<path d="M24 27.5C21.2 27.5 19.4 29.5 19.4 32.7C19.4 36.4 20.9 39.9 24 39.9C27.1 39.9 28.6 36.4 28.6 32.7C28.6 29.5 26.8 27.5 24 27.5Z" fill="#FFF3DD" stroke="#42131C" stroke-width=".85"/>' +
  '<path d="M21.7 34.3c.4 1.2.2 2.3-.4 2.8M26.3 34.3c-.4 1.2-.2 2.3.4 2.8" fill="none" stroke="#42131C" stroke-width="1" stroke-linecap="round"/>' +
  '<path d="M21.4 38.4q2.6 1.4 5.2 0-.8 1.2-2.6 1.2t-2.6-1.2Z" fill="#3B0F1A"/>' +
  '<path d="M17.9 25q1.25 1 2.5 0M27.6 25q1.25 1 2.5 0" fill="none" stroke="#42131C" stroke-width=".9" stroke-linecap="round"/>' +
  '<circle cx="19.15" cy="25.62" r=".42" fill="#3B0F1A"/>' +
  '<circle cx="28.85" cy="25.62" r=".42" fill="#3B0F1A"/>' +
  '<path d="M21.4 20.6C19.7 21 18.5 19.9 18.7 18.5C18.8 17.6 19.8 17.2 20.4 17.8" fill="none" stroke="#3B0F1A" stroke-width="1.5" stroke-linecap="round"/>' +
  '<ellipse cx="25.7" cy="19.1" rx="5.2" ry="3" transform="rotate(-6 25.7 19.1)" fill="#3B0F1A"/>' +
  '<path d="M29.2 17.3L29.6 14.2L31.8 16.2ZM32.8 16.3L34.7 14.5L34.5 17.5Z" fill="#3B0F1A"/>' +
  '<ellipse cx="31.4" cy="18.8" rx="2.9" ry="2.6" fill="#3B0F1A"/>' +
  '<path d="M30.8 18.8q.8.65 1.6 0" fill="none" stroke="#FFF3DD" stroke-width=".55" stroke-linecap="round"/>' +
  '<g fill="#FFF7E8" font-family="\'Bricolage Grotesque Variable\', \'Arial Black\', sans-serif" font-weight="800">' +
  '<text x="9.2" y="12.3" font-size="5.4">5¢</text>' +
  '<text x="33.2" y="12.8" font-size="3.4" text-anchor="middle">z</text>' +
  '<text x="37" y="12" font-size="5.2" text-anchor="middle">Z</text>' +
  '</g>' +
  '<rect x="7.4" y="7.4" width="33.2" height="33.2" rx=".8" fill="none" stroke="#17141C" stroke-width="1.6"/>'

const INK: Record<string, string | undefined> = {
  smiley:
    '<g fill="none" stroke="#2F55E8" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="24" cy="24" r="15.4" stroke-width="3.1"/>' +
    '<path d="M16.6 25.2c1.8 3.4 4.4 5.1 7.4 5.1s5.6-1.7 7.4-5.1" stroke-width="2.9"/>' +
    '<path d="M18.2 17.4v1.8M29.8 17.4v1.8" stroke-width="3.6"/>' +
    '</g>' +
    '<path d="M11.5 18.6c2.4-5.2 7-8.6 12.4-9" fill="none" stroke="#2F55E8" stroke-width="1" stroke-linecap="round" opacity=".35"/>',
  heart:
    '<path d="M24 38.4S10 30.1 10 20.1c0-5.1 4.1-8.6 8.8-8.6 2.5 0 4.5 1.2 5.2 3 .7-1.8 2.7-3 5.2-3 4.7 0 8.8 3.5 8.8 8.6 0 10-14 18.3-14 18.3z" fill="none" stroke="#FF5A4A" stroke-width="3.1" stroke-linejoin="round"/>' +
    '<path d="M15.6 17.4c1-2.2 3-3.6 5.4-3.8" fill="none" stroke="#FF5A4A" stroke-width="1.1" stroke-linecap="round" opacity=".45"/>',
  star:
    '<path d="M24 8.4l4.7 10 11 1.4-8.1 7.5 2.1 10.9L24 32.6l-9.7 5.6 2.1-10.9-8.1-7.5 11-1.4z" fill="none" stroke="#2F55E8" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M24 14.5l2.6 5.6 6.1.8-4.5 4.1 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.5-4.1 6.1-.8z" fill="#2F55E8" opacity=".14"/>',
  flower:
    '<g fill="none" stroke="#FF5A4A" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="24" cy="24" r="3.4" fill="#FF5A4A" stroke="none"/>' +
    '<path d="M24 20.6c-3.5-4.2-3.4-9.8.2-9.9 3 .1 3.3 5.3-.2 9.9z"/>' +
    '<path d="M27.4 23c5-2.4 10.2-1.3 9.5 2.2-.7 3-6 2.2-9.5-2.2z"/>' +
    '<path d="M26.4 26.6c3.2 4.6 2.6 10.1-1 9.9-3-.2-2.9-5.4 1-9.9z"/>' +
    '<path d="M21.8 26.9c-3.4 4.5-8.8 5.6-9.6 2.1-.7-2.9 4.3-4.6 9.6-2.1z"/>' +
    '<path d="M20.8 22.6c-4.9-2.9-7.6-7.7-4.6-8.9 2.8-1 5 3.4 4.6 8.9z"/>' +
    '</g>',
  thankyou:
    '<g transform="rotate(-5 24 24)" text-anchor="middle" font-family="\'Caveat\', \'Segoe Script\', \'Bradley Hand\', cursive" font-weight="700" fill="#2F55E8">' +
    '<text x="24" y="22.6" font-size="16.5">thank</text>' +
    '<text x="24" y="37.6" font-size="16.5">you</text>' +
    '<path d="M11.5 41.6c7.5 1.6 16.5 1.3 25-1.3" fill="none" stroke="#2F55E8" stroke-width="1.9" stroke-linecap="round" opacity=".7"/>' +
    '</g>',
  bolt:
    '<path d="M27.8 6.6L12.4 26.2h9.1l-2.4 15.4L34.9 21h-9.3z" fill="#FF5A4A" fill-opacity=".14" stroke="#FF5A4A" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M26.4 11.2L17.8 23" fill="none" stroke="#FF5A4A" stroke-width="1.1" stroke-linecap="round" opacity=".4"/>',
}

const LUXE: Record<
  string,
  ((date?: Date | string | null) => string) | undefined
> = {
  'wax-heart': () =>
    '<g transform="rotate(-6 24 24)">' +
    `<path d="${WAX_BLOB}" fill="#FF5A4A" stroke="#17141C" stroke-width="2.5" stroke-linejoin="round"/>` +
    '<circle cx="24" cy="24" r="12.6" fill="#EE463A" stroke="#17141C" stroke-width="1.5" opacity=".9"/>' +
    '<circle cx="24" cy="24" r="12.6" fill="none" stroke="#FF9E93" stroke-width="1" stroke-dasharray="1.6 2.8" opacity=".65"/>' +
    `<path d="${HEART_PATH}" fill="#FFDDD8" stroke="#17141C" stroke-width="1.8" stroke-linejoin="round"/>` +
    '<path d="M11.6 17c1.4-3 3.6-4.9 6.2-5.9" fill="none" stroke="#FFC7C0" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>' +
    '</g>',
  'wax-star': () =>
    '<g transform="rotate(7 24 24)">' +
    `<path d="${WAX_BLOB}" fill="#2F55E8" stroke="#17141C" stroke-width="2.5" stroke-linejoin="round"/>` +
    '<circle cx="24" cy="24" r="12.6" fill="#2145CE" stroke="#17141C" stroke-width="1.5" opacity=".92"/>' +
    '<circle cx="24" cy="24" r="12.6" fill="none" stroke="#8BA5FF" stroke-width="1" stroke-dasharray="1.6 2.8" opacity=".65"/>' +
    `<path d="${STAR_PATH}" fill="#DCE4FF" stroke="#17141C" stroke-width="1.7" stroke-linejoin="round"/>` +
    '<path d="M11.4 16.8c1.5-2.8 3.7-4.7 6.4-5.7" fill="none" stroke="#A9BBFF" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>' +
    '</g>',
  'foil-love': () =>
    '<g transform="rotate(-6 24 24)" text-anchor="middle" font-family="\'Caveat\', \'Segoe Script\', \'Bradley Hand\', cursive" font-weight="700">' +
    '<text x="24.7" y="23.6" font-size="16" fill="#9A6A19" opacity=".5">with</text>' +
    '<text x="24" y="22.8" font-size="16" fill="#E9B53C" stroke="#A9771F" stroke-width=".5">with</text>' +
    '<text x="25.2" y="39.4" font-size="18.5" fill="#9A6A19" opacity=".5">love</text>' +
    '<text x="24.4" y="38.6" font-size="18.5" fill="#F4C955" stroke="#A9771F" stroke-width=".5">love</text>' +
    '<path d="M10.6 42.8c9 2 19.5 1.6 28-1.6" fill="none" stroke="#E9B53C" stroke-width="1.7" stroke-linecap="round"/>' +
    '<path d="M8.4 9.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#F4C955"/>' +
    '<path d="M40.4 9.6l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#F7D77A"/>' +
    '<path d="M42 30.2l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="#F4C955"/>' +
    '</g>',
  postmark: (date) => {
    const { dateLine, year } = stampDateParts(date)
    return (
      '<g fill="none" stroke="#17141C" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="20" cy="24" r="15.6" stroke-width="2.3"/>' +
      '<circle cx="20" cy="24" r="11.6" stroke-width="1" opacity=".65"/>' +
      '<path d="M36.4 15.4c1.4-1.1 2.8-1.1 4.2 0s2.8 1.1 4.2 0" stroke-width="1.4"/>' +
      '<path d="M36.4 21.2c1.4-1.1 2.8-1.1 4.2 0s2.8 1.1 4.2 0" stroke-width="1.4"/>' +
      '<path d="M36.4 27c1.4-1.1 2.8-1.1 4.2 0s2.8 1.1 4.2 0" stroke-width="1.4"/>' +
      '<path d="M36.4 32.8c1.4-1.1 2.8-1.1 4.2 0s2.8 1.1 4.2 0" stroke-width="1.4"/>' +
      '</g>' +
      '<g text-anchor="middle" fill="#17141C" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">' +
      '<text x="20" y="16.6" font-size="3.4" letter-spacing=".55">THANKFUL</text>' +
      `<text x="20" y="25.4" font-size="5.1" font-weight="700">${dateLine}</text>` +
      `<text x="20" y="30.8" font-size="4.1" letter-spacing=".5">${year}</text>` +
      '</g>'
    )
  },
  'critter-postage': () => '<g>' + CRITTER_POSTAGE_ART + '</g>',
}

const INK_FALLBACK = INK.smiley ?? ''

/** Full inline SVG for one stamp, self-contained and sized by its container. */
export function renderStampSvg(
  stamp: StampId | string,
  date?: Date | string | null,
): string {
  const ink = INK[stamp]
  const luxe = LUXE[stamp]
  const body = ink ?? (luxe ? luxe(date) : INK_FALLBACK)
  return (
    '<svg class="stamp-svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    body +
    '</svg>'
  )
}
