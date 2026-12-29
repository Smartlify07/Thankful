import { describe, expect, it } from 'vitest'
import {
  GIFT_MAX_BYTES,
  MAX_STAMPS as RUNTIME_MAX,
  STAMP_IDS as RUNTIME_STAMP_IDS,
  renderGiftHtml,
  renderStampSvg,
  resolveDesign,
  stampDateParts,
} from '@/gift-runtime'
import type { GiftPayload, StampId } from '@/gift-runtime'
import {
  MAX_PHOTOS as RUNTIME_PHOTOS,
  MAX_PHOTO_DATA_URL as RUNTIME_PHOTO_MAX,
} from '@/gift-runtime/photos'
import {
  INK_STAMP_IDS as LIB_INK,
  LUXE_STAMP_IDS as LIB_LUXE,
  MAX_STAMPS as LIB_MAX,
  STAMP_IDS as LIB_STAMP_IDS,
} from '@/lib/stamps'
import { MAX_PHOTOS, MAX_PHOTO_DATA_URL } from '@/lib/photos'
import { normalizeGiftPayload } from '@/gift-runtime/design'

const id = (n: number) =>
  `11111111-1111-4111-8111-${String(n).padStart(12, '0')}`
const photoUrl = `data:image/jpeg;base64,${'A'.repeat(160)}`
const base = { recipientName: 'Ada', senderName: 'Obi', body: 'Thank you!' }

function payloadWithDecor(order = 'stamps-first'): GiftPayload {
  const stamp = (n: number, kind: StampId, extra = {}) => ({
    id: id(n),
    stamp: kind,
    x: 0.4,
    y: 0.5,
    r: -6,
    ...extra,
  })
  const stamps = [
    stamp(1, 'heart'),
    stamp(2, 'postmark', { x: 0.7, y: 0.2, r: 4 }),
    stamp(3, 'wax-heart', { x: 0.25, y: 0.75 }),
  ]
  const photo = {
    id: id(9),
    x: 0.55,
    y: 0.45,
    w: 0.42,
    r: 5,
    aspect: 1.5,
  }
  return {
    ...base,
    createdAt: new Date(2026, 11, 18, 12, 0, 0).toISOString(),
    design: {
      sheet: 'ruled' as const,
      stickers: ['heart'],
      stamps: order === 'photos-first' ? [...stamps].reverse() : stamps,
      photos: [photo],
    },
    photos: [{ id: id(9), dataUrl: photoUrl }],
  }
}

describe('stamp & photo constants stay in sync', () => {
  it('matches the app lib and the dependency-free runtime tables', () => {
    expect([...RUNTIME_STAMP_IDS]).toEqual([...LIB_STAMP_IDS])
    expect(LIB_STAMP_IDS).toEqual([...LIB_INK, ...LIB_LUXE])
    expect(RUNTIME_MAX).toBe(LIB_MAX)
    expect(RUNTIME_PHOTOS).toBe(MAX_PHOTOS)
    expect(RUNTIME_PHOTO_MAX).toBe(MAX_PHOTO_DATA_URL)
  })
})

describe('stamp art', () => {
  it('renders an inline, self-contained SVG for every stamp', () => {
    for (const stampId of RUNTIME_STAMP_IDS) {
      const svg = renderStampSvg(stampId)
      expect(svg.startsWith('<svg class="stamp-svg"')).toBe(true)
      expect(svg.endsWith('</svg>')).toBe(true)
      expect(svg).not.toMatch(/https?:\/\//i)
      expect(svg).not.toMatch(/<script/i)
      expect(svg).not.toMatch(/onload|onerror/i)
    }
    expect(renderStampSvg('unknown')).toContain('<svg')
  })

  it('formats the postmark date and stamps it into the postmark SVG', () => {
    const date = new Date(2026, 11, 18, 9, 30)
    expect(stampDateParts(date)).toEqual({ dateLine: '18 DEC', year: '2026' })
    expect(stampDateParts(new Date('not a date'))).toEqual(
      stampDateParts(new Date()),
    )
    const svg = renderStampSvg('postmark', date)
    expect(svg).toContain('18 DEC')
    expect(svg).toContain('2026')
    expect(svg).toContain('THANKFUL')
  })

  it('renders the critter postage keepsake as self-contained luxe art', () => {
    const svg = renderStampSvg('critter-postage')
    expect(svg).toContain('5¢')
    expect(svg).toContain('FFF7E8')
    expect(svg).not.toMatch(/data:image|https?:\/\//i)

    const html = renderGiftHtml({
      ...base,
      design: {
        stamps: [
          {
            id: id(5),
            stamp: 'critter-postage',
            x: 0.5,
            y: 0.5,
            r: 0,
          },
        ],
      },
    })
    expect(html.match(/class="sheet-stamp paper-stamp"/g)).toHaveLength(1)
    expect(html).toContain('data-luxe="true"')
    expect(html).toContain('5¢')
  })
})

describe('renderGiftHtml with stamps and photos', () => {
  it('draws stamps with their kind, tilt and position', () => {
    const html = renderGiftHtml(payloadWithDecor())
    expect(html.match(/class="sheet-stamp paper-stamp"/g)).toHaveLength(3)
    expect(html).toContain('left:40%;top:50%;--r:-6deg')
    expect(html).toContain('left:25%;top:75%;--r:-6deg')
    // Only wax & foil keepsakes are flagged as luxe (ink marks blend into paper).
    expect(html.match(/data-luxe="true"/g)?.length).toBe(2)
    expect(html).toContain('18 DEC')
    expect(html).toContain('2026')
    expect(html.match(/<svg class="stamp-svg"/g)).toHaveLength(3)
  })

  it('draws a taped photo as a liftable button with the data URL inline', () => {
    const html = renderGiftHtml(payloadWithDecor('photos-first'))
    expect(html.match(/class="sheet-photo paper-photo"/g)).toHaveLength(1)
    expect(html).toContain(
      'aria-label="Photo 1, tap to lift it aside to read underneath"',
    )
    expect(html).toContain('aria-pressed="false"')
    expect(html).toContain('left:55%;top:45%;--w:42%;--r:5deg')
    expect(html).toContain(
      `<img src="${photoUrl}" alt="" style="aspect-ratio:1.5"`,
    )
    expect(html).toContain('class="photo-print"')
    expect(html).toContain('class="photo-print-tape"')
    // Photo layer paints after stamps so it sits on top of the paper art.
    expect(html.indexOf('class="sheet-stamp')).toBeLessThan(
      html.indexOf('class="sheet-photo'),
    )
  })

  it('round-trips stamps, placements and photo bytes through the JSON payload', () => {
    const html = renderGiftHtml(payloadWithDecor())
    const match = html.match(
      /<script type="application\/json" id="gift-payload">([\s\S]*?)<\/script>/,
    )
    expect(match).toBeTruthy()
    const parsed = JSON.parse(match![1])
    expect(parsed.design.stamps).toHaveLength(3)
    expect(parsed.design.photos).toHaveLength(1)
    expect(parsed.photos).toEqual([{ id: id(9), dataUrl: photoUrl }])
  })

  it('keeps the plain shell under the gift budget', () => {
    const html = renderGiftHtml({ ...base, design: { stamps: [], photos: [] } })
    expect(html.length).toBeLessThanOrEqual(GIFT_MAX_BYTES)
  })
})

describe('stamp and photo sanitization', () => {
  it('clamps coordinates, drops junk and duplicates, and caps stamps at 24', () => {
    const raw = {
      stamps: [
        { id: 'a', stamp: 'heart', x: -5, y: 9, r: 200 },
        { id: 'b', stamp: 'star', x: 0.5, y: 0.5, r: 0 },
        { id: 'c', stamp: 'flower', x: 0.5, y: 0.5, r: 0 },
        { id: 'd', stamp: 'bolt', x: 0.5, y: 0.5, r: 0 },
        { id: 'a', stamp: 'heart', x: 0.5, y: 0.5, r: 0 },
        { id: 'e', stamp: 'wax-star', x: 0.5, y: 0.5, r: 0 },
        { id: 'f', stamp: 'nope', x: 0.5, y: 0.5, r: 0 },
        { stamp: 'heart' },
      ],
    }
    const resolved = resolveDesign(raw)
    expect(resolved.stamps.map((s) => s.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(resolved.stamps[0]).toMatchObject({ x: 0, y: 1, r: 45 })

    const many = Array.from({ length: 30 }, (_, i) => ({
      id: `s${i}`,
      stamp: 'heart',
      x: 0.5,
      y: 0.5,
      r: 0,
    }))
    expect(resolveDesign({ stamps: many }).stamps).toHaveLength(24)
  })

  it('drops photo placements whose bytes are missing, invalid or orphaned', () => {
    const design = {
      photos: [
        { id: 'p1', x: 0.5, y: 0.5, w: 0.4, r: 0, aspect: 1.5 },
        { id: 'p2', x: 0.5, y: 0.5, w: 0.4, r: 0, aspect: 1.5 },
        { id: 'p1', x: 0.2, y: 0.2, w: 0.2, r: 0, aspect: 1 },
      ],
    }
    const payload = normalizeGiftPayload({
      ...base,
      design,
      photos: [
        { id: 'p1', dataUrl: photoUrl },
        { id: 'p1', dataUrl: photoUrl },
        { id: 'p2', dataUrl: 'https://evil.test/x.png' },
        { id: 'orphan', dataUrl: photoUrl },
      ],
    })
    expect(payload.photos).toEqual([{ id: 'p1', dataUrl: photoUrl }])
    expect(payload.design?.photos?.map((p) => p.id)).toEqual(['p1'])
  })

  it('renders nothing for missing photo data and never injects hostile URLs', () => {
    const noData = renderGiftHtml({
      ...base,
      design: {
        photos: [{ id: 'p1', x: 0.5, y: 0.5, w: 0.4, r: 0, aspect: 1.5 }],
      },
    })
    expect(noData).not.toContain('class="sheet-photo')

    const hostileUrl = `${photoUrl.replace('AAAA', 'AAAA')}" onerror="alert(1)`
    const hostile = renderGiftHtml({
      ...base,
      design: {
        stamps: [{ id: 'x', stamp: '<script>' as never, x: 0.5, y: 0.5, r: 0 }],
        photos: [{ id: 'p1', x: 0.5, y: 0.5, w: 0.4, r: 0, aspect: 1.5 }],
      },
      photos: [{ id: 'p1', dataUrl: hostileUrl }],
    })
    // The bundled three.js runtime legitimately mentions `onError` in its
    // loader code, so scan the rendered markup (before the scripts) instead.
    const markup = hostile.slice(0, hostile.indexOf('<script'))
    expect(markup).not.toContain('onerror')
    expect(hostile).not.toContain('alert(1)')
    expect(hostile).not.toContain('class="sheet-photo')
    expect(hostile).not.toContain('class="sheet-stamp')
  })
})
