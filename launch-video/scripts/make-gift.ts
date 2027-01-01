import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { renderGiftHtml } from '../../src/gift-runtime/index.ts'

const outDir = join(process.cwd(), 'launch-video', 'assets', 'gift')
await mkdir(outDir, { recursive: true })

const html = renderGiftHtml({
  recipientName: 'Ada',
  senderName: 'Obinna',
  body:
    'Thank you for being the friend who always remembers the small things.\n' +
    'This year would have felt heavier without you in it.',
  design: {
    sheet: 'ruled',
    stickers: ['smiley', 'bolt', 'heart', 'flower', 'star', 'leaf'],
    stamps: [
      { id: 's1', stamp: 'critter-postage', x: 0.8, y: 0.76, r: -8 },
      { id: 's2', stamp: 'wax-heart', x: 0.14, y: 0.78, r: 7 },
    ],
  },
  createdAt: '2026-12-16T10:00:00.000Z',
})

const target = join(outDir, 'gift-ada.html')
await writeFile(target, html, 'utf8')
console.log(`${target} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`)
