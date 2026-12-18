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
