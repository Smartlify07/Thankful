import { chromium } from '@playwright/test'
import { mkdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const FPS = 30
const DURATION = 40
const TOTAL = FPS * DURATION
const WORKERS = 4
const RANGE_START = Number(process.argv[2] ?? 0)
const RANGE_END = Number(process.argv[3] ?? TOTAL)
const PARTIAL = process.argv.length > 2

const root = process.cwd()
const framesDir = join(root, 'launch-video', 'frames')
if (!PARTIAL) await rm(framesDir, { recursive: true, force: true })
await mkdir(framesDir, { recursive: true })

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--disable-gpu-vsync', '--disable-frame-rate-limit'],
})
const url = pathToFileURL(join(root, 'launch-video', 'film.html')).href

async function worker(workerIndex) {
  const start = Math.floor(RANGE_START + ((RANGE_END - RANGE_START) * workerIndex) / WORKERS)
  const end = Math.floor(RANGE_START + ((RANGE_END - RANGE_START) * (workerIndex + 1)) / WORKERS)
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.on('pageerror', (e) => console.log(`[w${workerIndex} pageerror]`, e.message))
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.waitForFunction(() => window.__filmReady === true, null, { timeout: 120000 })
  for (let i = start; i < end; i += 1) {
    const t = i / FPS
    await page.evaluate(async (time) => {
      window.__film.seek(time)
      const img = document.getElementById('gift-frame')
      if (!img.complete) {
        await new Promise((resolve) => {
          img.onload = resolve
          img.onerror = resolve
        })
      }
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    }, t)
    await page.screenshot({
      path: join(framesDir, `frame-${String(i).padStart(5, '0')}.jpg`),
      type: 'jpeg',
      quality: 94,
    })
    if ((i - start) % 60 === 0) console.log(`worker ${workerIndex}: ${i}/${end}`)
  }
  await context.close()
  console.log(`worker ${workerIndex} done (${start}-${end - 1})`)
}

const started = Date.now()
await Promise.all(Array.from({ length: WORKERS }, (_, i) => worker(i)))
await browser.close()
console.log(`rendered frames ${RANGE_START}-${RANGE_END - 1} in ${((Date.now() - started) / 1000).toFixed(1)}s`)
