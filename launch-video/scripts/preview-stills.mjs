import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const outDir = join(root, 'launch-video', 'review')
await mkdir(outDir, { recursive: true })
const times = process.argv.slice(2).map(Number).filter((n) => Number.isFinite(n))
const stills = times.length ? times : [1.2, 2.8, 4.6, 7.2, 10.2, 11.4, 12.7, 14.2, 17.3, 19.7, 21.8, 23.2, 24.9, 25.9, 27.2, 28.9, 30.2, 30.9, 31.5, 33.2, 36.8, 38.8]

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
const page = await context.newPage()
page.on('console', (m) => {
  if (m.type() === 'error') console.log('[console]', m.text())
})
page.on('pageerror', (e) => console.log('[pageerror]', e.message))
const url = pathToFileURL(join(root, 'launch-video', 'film.html')).href
await page.goto(url, { waitUntil: 'load' })
await page.waitForFunction(() => window.__filmReady === true, null, { timeout: 60000 })
for (const t of stills) {
  await page.evaluate(async (time) => {
    window.__film.seek(time)
    const img = document.getElementById('gift-frame')
    if (!img.complete) {
      await new Promise((resolve) => {
        img.onload = resolve
        img.onerror = resolve
      })
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  }, t)
  const name = `still-${t.toFixed(1).padStart(4, '0')}.jpg`
  await page.screenshot({ path: join(outDir, name), type: 'jpeg', quality: 88 })
  console.log('shot', t, name)
}
await browser.close()
