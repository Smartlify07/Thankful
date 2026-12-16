// Writes preview copies of the self-contained gift HTML so the scene can be
// reviewed straight from disk (file://, no network) or opened in a browser.
//
//   pnpm exec tsx scripts/preview-gift.ts
//
// Output: C:\Users\anosi\AppData\Local\Temp\opencode\gift-preview\*.html
// (override with GIFT_PREVIEW_DIR). Preview files are never committed.

import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { renderGiftHtml } from '../src/gift-runtime/index.ts'
import type { GiftPayload } from '../src/gift-runtime/types.ts'

const outDir =
  process.env.GIFT_PREVIEW_DIR ??
  'C:\\Users\\anosi\\AppData\\Local\\Temp\\opencode\\gift-preview'

const samples: Array<{ file: string; payload: GiftPayload }> = [
  {
    file: 'sample-ada.html',
    payload: {
      recipientName: 'Ada',
      senderName: 'Obinna',
      body:
        'Thank you for being the friend who always remembers the small things.\n' +
        'This year would have felt heavier without you in it.\n' +
        '\n' +
        "You showed up on the greyest Tuesday with soup and terrible jokes, and somehow that made the whole week lighter. I'm so glad we're on the same team.",
      createdAt: '2026-12-16T10:00:00.000Z',
    },
  },
  {
    file: 'sample-hostile.html',
    payload: {
      recipientName: `<img src=x onerror=alert(1)> "Ada" & 'friends' 😀`,
      senderName: `Obi </script><script>alert(2)</script> & Co`,
      body:
        '<script>alert("body")</script> & "quotes" \'single\' — emoji 🎁✨\n' +
        'Second line with </script> and <b>tags</b> that must stay text.\n' +
        '\n' +
        'Line after a blank line: 5 < 6 & 7 > 2.',
      design: { sheet: 'classic' },
      createdAt: '2026-12-16T10:05:00.000Z',
    },
  },
  {
    file: 'sample-all-stickers.html',
    payload: {
      recipientName: 'Mum',
      senderName: 'Ife',
      body:
        'Every good thing I know about showing up for people, I learned watching you.\n' +
        'Thank you for the long calls, the packed food, and the way you always ask one more question.\n' +
        '\n' +
        'I hope this little box makes you smile the way you make everyone else smile.',
      design: {
        sheet: 'ruled',
        stickers: [
          'smiley',
          'bolt',
          'heart',
          'flower',
          'star',
          'leaf',
          'moon',
          'gift',
        ],
      },
      createdAt: '2026-12-16T10:10:00.000Z',
    },
  },
]

await mkdir(outDir, { recursive: true })

for (const sample of samples) {
  const html = renderGiftHtml(sample.payload)
  const target = join(outDir, sample.file)
  const bytes = Buffer.byteLength(html, 'utf8')
  await writeFile(target, html, 'utf8')
  console.log(`${target}  (${(bytes / 1024).toFixed(1)} KB)`)
}
