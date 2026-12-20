import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SHEET,
  DEFAULT_STICKERS,
  GIFT_CSP,
  GIFT_MAX_BYTES,
  MAX_STICKERS,
  SHEET_STYLES,
  STICKER_IDS,
  bodyToLines,
  renderBodyHtml,
  renderGiftHtml,
  resolveDesign,
  serializePayload,
} from '@/gift-runtime'
import type { GiftDesign, GiftPayload } from '@/gift-runtime'

const PAYLOAD_TAG =
  /<script type="application\/json" id="gift-payload">([\s\S]*?)<\/script>/

function extractPayloadJson(html: string): string {
  const match = html.match(PAYLOAD_TAG)
  if (!match) throw new Error('gift payload script tag not found')
  return match[1]
}

describe('gift runtime — escaping and injection safety', () => {
  const hostile: GiftPayload = {
    recipientName: `Ada <script>alert("x")</script> & "friends" 'forever' 😀`,
    senderName: `Obi </script><img src=x onerror=alert(1)> & Co`,
    body:
      'Line one <script>alert("body")</script> & "quotes" \'single\'\n' +
      'Second line with </script> and & and emoji 🎁✨\n' +
      '\n' +
      'After a gap: 5 < 6 > 2',
    design: { sheet: 'ruled', stickers: ['smiley', 'gift'] },
    createdAt: '2026-12-16T10:00:00.000Z',
  }

  it('escapes hostile names and body, with no raw injected script', () => {
    const html = renderGiftHtml(hostile)

    expect(html).not.toMatch(/<script>alert/i)
    expect(html).not.toContain('<img src=x')
    expect(html).toContain(
      '&lt;script&gt;alert(&quot;body&quot;)&lt;/script&gt;',
    )
    expect(html).toContain(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &quot;friends&quot; &#39;forever&#39; 😀',
    )
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt; &amp; Co')

    // Only our two inline script elements close with </script>.
    expect(html.match(/<\/script>/gi)).toHaveLength(2)
  })

  it('embeds the payload as JSON that round-trips and cannot break out', () => {
    const html = renderGiftHtml(hostile)
    const rawJson = extractPayloadJson(html)

    expect(rawJson).not.toMatch(/[<>&\u2028\u2029]/)
    expect(JSON.parse(rawJson)).toEqual({
      recipientName: hostile.recipientName,
      senderName: hostile.senderName,
      body: hostile.body,
      design: {
        sheet: 'ruled',
        stickers: ['smiley', 'gift'],
        stamps: [],
        photos: [],
      },
      createdAt: hostile.createdAt,
    })
  })

  it('serializePayload escapes line/paragraph separators too', () => {
    const value = { body: 'a\u2028b\u2029c', html: '</script><!--' }
    const raw = serializePayload(value)
    expect(raw).not.toMatch(/[\u2028\u2029]/)
    expect(raw).not.toContain('</script>')
    expect(JSON.parse(raw)).toEqual(value)
  })
})

describe('gift runtime — self-contained output', () => {
  const html = renderGiftHtml({
    recipientName: 'Ada',
    senderName: 'Obinna',
    body: 'Thank you for everything.',
  })

  it('contains no external network references', () => {
    expect(html).not.toMatch(/src\s*=\s*["']\s*(https?:)?\/\//i)
    expect(html).not.toMatch(/href\s*=\s*["']\s*(https?:)?\/\//i)
    expect(html).not.toMatch(/@import/i)
    expect(html).not.toMatch(/url\(\s*['"]?\s*https?:/i)
    expect(html).not.toMatch(/\bfetch\s*\(/)
    expect(html).not.toMatch(/XMLHttpRequest/)
    expect(html).not.toMatch(/new\s+WebSocket/)
    // The only URLs allowed are XML namespace identifiers: the SVG namespace
    // (inline SVG without xmlns) and the XHTML namespace three.js passes to
    // document.createElementNS. Namespaces are never fetched.
    expect(
      html
        .replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')
        .replace(/"http:\/\/www\.w3\.org\/1999\/xhtml"/g, ''),
    ).not.toMatch(/https?:\/\//i)
  })

  it('stays within the 900 KB uncompressed budget', () => {
    const bytes = new TextEncoder().encode(html).length
    expect(GIFT_MAX_BYTES).toBe(900_000)
    expect(bytes).toBeLessThanOrEqual(900_000)
  })
})

describe('gift runtime — document head and security meta', () => {
  it('includes strict CSP, noindex, viewport, theme color and escaped title', () => {
    const name = 'Tom & Jerry <3'
    const html = renderGiftHtml({
      recipientName: name,
      senderName: 'Obinna',
      body: 'Hi',
    })

    expect(html.startsWith('<!doctype html>')).toBe(true)
    expect(html).toContain('<html lang="en">')
    expect(GIFT_CSP).toBe(
      "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'",
    )
    expect(html).toContain(
      `<meta http-equiv="Content-Security-Policy" content="${GIFT_CSP}">`,
    )
    expect(html).toContain('<meta name="robots" content="noindex">')
    expect(html).toContain(
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    )
    expect(html).toContain('<meta name="theme-color" content="#2F55E8">')
    expect(html).toContain(
      '<title>A thank-you for Tom &amp; Jerry &lt;3</title>',
    )
    expect(html).toContain(
      'aria-label="Open your gift for Tom &amp; Jerry &lt;3"',
    )
  })
})

describe('gift runtime — design defaults and weird inputs', () => {
  it('resolves missing or weird design input to safe defaults without throwing', () => {
    expect(resolveDesign(undefined)).toEqual({
      sheet: DEFAULT_SHEET,
      stickers: [...DEFAULT_STICKERS],
      stamps: [],
      photos: [],
    })
    expect(DEFAULT_STICKERS.length).toBeGreaterThanOrEqual(5)
    expect(DEFAULT_STICKERS.length).toBeLessThanOrEqual(6)

    const weirdInputs: Array<unknown> = [
      null,
      42,
      'neon',
      [],
      { sheet: 'neon' },
      { stickers: 'smiley' },
      { stickers: [1, 2, 'nope', null] },
      { stickers: [] },
      { sheet: {}, stickers: { length: 3 } },
    ]

    for (const weird of weirdInputs) {
      const resolved = resolveDesign(weird)
      expect(SHEET_STYLES).toContain(resolved.sheet)
      expect(resolved.stickers.length).toBeGreaterThan(0)
      for (const id of resolved.stickers) {
        expect(STICKER_IDS).toContain(id)
      }
    }

    expect(
      resolveDesign({
        sheet: 'classic',
        stickers: ['star', 'star', 'bolt', 5, 'gift', 'bolt'],
      }),
    ).toEqual({
      sheet: 'classic',
      stickers: ['star', 'bolt', 'gift'],
      stamps: [],
      photos: [],
    })

    expect(resolveDesign({ stickers: [...STICKER_IDS] })).toEqual({
      sheet: DEFAULT_SHEET,
      stickers: STICKER_IDS.slice(0, 8),
      stamps: [],
      photos: [],
    })
    expect(MAX_STICKERS).toBe(8)
  })

  it('renders default, partial, all-eight and weird sticker lists safely', () => {
    const base = { recipientName: 'Ada', senderName: 'Obi', body: 'Hi' }

    const withDefaults = renderGiftHtml(base)
    expect(withDefaults.match(/class="sticker s\d"/g)).toHaveLength(
      DEFAULT_STICKERS.length,
    )

    const allEight = renderGiftHtml({
      ...base,
      design: { sheet: 'taped', stickers: [...STICKER_IDS].slice(0, 8) },
    })
    expect(allEight.match(/class="sticker s\d"/g)).toHaveLength(8)
    expect(allEight.match(/class="sticker-svg"/g)).toHaveLength(8)
    expect(allEight).toContain('data-sheet="taped"')
    expect(allEight).toContain('class="paper-tape"')

    expect(() =>
      renderGiftHtml({
        ...base,
        design: { sheet: 'neon', stickers: 'nope' } as unknown as GiftDesign,
      }),
    ).not.toThrow()

    const weird = renderGiftHtml({
      ...base,
      design: null as unknown as GiftDesign,
    })
    expect(weird.match(/class="sticker s\d"/g)).toHaveLength(
      DEFAULT_STICKERS.length,
    )
  })
})

describe('gift runtime — note body paragraphs and signature', () => {
  it('turns newlines into paragraph elements and preserves line breaks', () => {
    const body =
      'First line\nSecond line & <more>\r\n\r\nFourth after gap  \n\n'
    const html = renderGiftHtml({
      recipientName: 'Ada',
      senderName: 'Obinna',
      body,
    })

    expect(bodyToLines(body)).toEqual([
      'First line',
      'Second line & <more>',
      '',
      'Fourth after gap  ',
    ])
    expect(html).toContain('<p class="sheet-p">First line</p>')
    expect(html).toContain(
      '<p class="sheet-p">Second line &amp; &lt;more&gt;</p>',
    )
    expect(html).toContain('<p class="sheet-gap" aria-hidden="true"></p>')
    expect(html).toContain('<p class="sheet-p">Fourth after gap  </p>')
    expect(html.match(/<p class="sheet-p">/g)).toHaveLength(3)

    const first = html.indexOf('First line')
    const second = html.indexOf('Second line')
    const gap = html.indexOf('<p class="sheet-gap"')
    const fourth = html.indexOf('Fourth after gap')
    expect(first).toBeLessThan(second)
    expect(second).toBeLessThan(gap)
    expect(gap).toBeLessThan(fourth)

    expect(renderBodyHtml('')).toBe('')
    expect(bodyToLines('   \n\n  ')).toEqual([])
  })

  it('renders the display salutation, coral signature and footer; omits empty signature', () => {
    const html = renderGiftHtml({
      recipientName: 'Ada',
      senderName: '  Obinna  ',
      body: 'Thank you',
    })
    expect(html).toContain('<h1 class="sheet-to paper-salutation">To Ada,</h1>')
    expect(html).toContain('<p class="sheet-sign paper-sign">— Obinna</p>')
    expect(html).toContain(
      '<p class="sheet-footer paper-meta">Sent with Thankful</p>',
    )
    // Every note opens on the composer's ruled, taped paper.
    expect(html).toContain('class="sheet paper-face paper-ruled"')
    expect(html).toContain('class="paper-tape"')

    for (const senderName of ['', '   ']) {
      const noSign = renderGiftHtml({
        recipientName: 'Ada',
        senderName,
        body: 'Thank you',
      })
      expect(noSign).not.toContain('<p class="sheet-sign')
    }
  })
})

describe('gift runtime — occasion kits', () => {
  const base = { recipientName: 'Ada', senderName: 'Obi', body: 'Thank you' }

  it('themes the scene and badges the box for each kit', () => {
    for (const id of [
      'birthday',
      'wedding',
      'graduation',
      'newbaby',
    ] as const) {
      const html = renderGiftHtml({ ...base, design: { occasion: id } })
      expect(html).toContain(`data-occasion="${id}"`)
      expect(html).toContain('class="face-badge"')
      expect(html.match(/class="sticker s\d"/g)).toHaveLength(6)
    }
  })

  it('leaves classic notes untouched and keeps the badge out', () => {
    const html = renderGiftHtml(base)
    // The stylesheet always carries [data-occasion=…] selectors; the root does not.
    expect(html).not.toContain('data-occasion="')
    expect(html).toContain('<div class="gift" id="gift" data-state="closed">')
    expect(html).not.toContain('class="face-badge"')
  })

  it('rejects unknown occasions and keeps explicit stickers', () => {
    const html = renderGiftHtml({
      ...base,
      design: { occasion: 'neon', stickers: ['moon'] } as never,
    })
    expect(html).not.toContain('data-occasion="')
    expect(html.match(/class="sticker s\d"/g)).toHaveLength(1)
  })

  it('keeps the six default stickers for a classic note without a kit', () => {
    const html = renderGiftHtml(base)
    expect(html.match(/class="sticker s\d"/g)).toHaveLength(
      DEFAULT_STICKERS.length,
    )
  })
})

describe('gift runtime — online postscript', () => {
  const base = { recipientName: 'Ada', senderName: 'Obi', body: 'Thank you' }

  it('adds the send-your-own postscript only when asked', () => {
    expect(renderGiftHtml(base)).not.toContain('id="gift-own"')

    const online = renderGiftHtml(base, { makeYourOwn: true })
    expect(online).toContain('class="sheet-own" id="gift-own"')
    expect(online).toContain('Send your own thank-you')
    expect(online).toContain('P.S.')
  })
})
