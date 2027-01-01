import { chromium } from '@playwright/test'
import { copyFile, mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const outDir = join(root, 'launch-video', 'assets', 'clips')
const shotsDir = join(outDir, '_screencast')
const framesDir = join(outDir, 'gift')
const log = (...args) => console.log(new Date().toISOString(), ...args)
await rm(shotsDir, { recursive: true, force: true })
await mkdir(shotsDir, { recursive: true })

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--enable-gpu-rasterization',
    '--use-angle=swiftshader',
  ],
})
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
})
const page = await context.newPage()
// Render the animation in 10x slow motion so the slow software WebGL still
// yields ~25 frames per animation second for the screencast.
const SLOW = 10
await page.addInitScript((scale) => {
  const realNow = performance.now.bind(performance)
  const t0 = realNow()
  const now = () => (realNow() - t0) * scale
  performance.now = now
  const realRaf = window.requestAnimationFrame.bind(window)
  const realCancel = window.cancelAnimationFrame.bind(window)
  window.requestAnimationFrame = (cb) => realRaf(() => cb(now()))
  window.cancelAnimationFrame = (id) => realCancel(id)
  const realSetTimeout = window.setTimeout.bind(window)
  window.setTimeout = (cb, delay = 0, ...args) =>
    realSetTimeout(cb, Number(delay) / scale, ...args)
  const realSetInterval = window.setInterval.bind(window)
  window.setInterval = (cb, delay = 0, ...args) =>
    realSetInterval(cb, Number(delay) / scale, ...args)
  const realDateNow = Date.now.bind(Date)
  const d0 = realDateNow()
  Date.now = () => d0 + (realDateNow() - d0) * scale
}, 1 / SLOW)
page.on('console', (msg) => {
  if (msg.type() === 'error') log('[console.error]', msg.text())
})
let clickAt = 0
await page.exposeFunction('__giftClicked', () => {
  clickAt = Date.now()
  log('clicked')
})
const giftUrl = pathToFileURL(
  join(root, 'launch-video', 'assets', 'gift', 'gift-ada.html'),
).href
log('goto')
await page.goto(giftUrl, { waitUntil: 'load' })
log('loaded')
await page.addStyleTag({
  content: `
    .gift { --box: 350px !important; }
    .stickers { width: 1480px !important; height: 860px !important; --st: 104px !important; }
    .to-name-text { font-size: 310px !important; }
    .sheet-rise { zoom: 1.42; }
    .s1 { --x: 12% !important; --y: 16% !important; }
    .s2 { --x: 86% !important; --y: 12% !important; }
    .s3 { --x: 88% !important; --y: 66% !important; }
    .s4 { --x: 10% !important; --y: 76% !important; }
    .s5 { --x: 33% !important; --y: 3% !important; }
    .s6 { --x: 68% !important; --y: 94% !important; }
    .s7 { --x: 2% !important; --y: 45% !important; }
    .s8 { --x: 93% !important; --y: 39% !important; }
    #film-cursor {
      position: fixed; z-index: 9999; left: 0; top: 0; width: 44px; height: 52px;
      pointer-events: none; transform-origin: 6px 4px; will-change: transform; opacity: 0;
      filter: drop-shadow(3px 4px 0 rgba(23,20,28,.35));
    }
    #film-ripple {
      position: fixed; z-index: 9998; left: 0; top: 0; width: 70px; height: 70px;
      margin: -35px 0 0 -35px; border-radius: 50%; border: 5px solid #FFF7E8;
      pointer-events: none; opacity: 0; will-change: transform, opacity;
    }
  `,
})
log('styled')
await page.evaluate(() => {
  const cursor = document.createElement('div')
  cursor.id = 'film-cursor'
  cursor.innerHTML = `<svg viewBox="0 0 44 52" width="44" height="52"><path d="M5 4 L5 40 L15.5 30.5 L23 47 L31 43.5 L23.5 27.5 L38 27.5 Z" fill="#FFFDF6" stroke="#17141C" stroke-width="4" stroke-linejoin="round"/></svg>`
  document.body.appendChild(cursor)
  const ripple = document.createElement('div')
  ripple.id = 'film-ripple'
  document.body.appendChild(ripple)
  window.__runGiftCue = () =>
    new Promise((resolve) => {
      const CURSOR_START = [1600, 850]
      const TARGET = [960, 530]
      const MOVE_MS = 1050
      const CLICK_AT = 1500
      const POSE_AT = 2600
      const t0 = performance.now()
      let clicked = false
      function frame(now) {
        const t = now - t0
        cursor.style.opacity = '1'
        const p = Math.min(1, Math.max(0, t / MOVE_MS))
        const e = 1 - Math.pow(1 - p, 3)
        const x = CURSOR_START[0] + (TARGET[0] - CURSOR_START[0]) * e
        const y =
          CURSOR_START[1] +
          (TARGET[1] - CURSOR_START[1]) * e -
          Math.sin(e * Math.PI) * 26
        const press = t > CLICK_AT - 80 && t < CLICK_AT + 150 ? 0.86 : 1
        cursor.style.transform = `translate(${x}px, ${y}px) scale(${press})`
        const rp = Math.min(1, Math.max(0, (t - CLICK_AT) / 520))
        ripple.style.transform = `translate(${TARGET[0]}px, ${TARGET[1]}px) scale(${0.3 + rp * 1.5})`
        ripple.style.opacity = String(rp > 0 && rp < 1 ? (1 - rp) * 0.9 : 0)
        if (t >= CLICK_AT && !clicked) {
          clicked = true
          window.__giftClicked?.()
          document.getElementById('gift-box').click()
        }
        if (t > CLICK_AT + 380) {
          cursor.style.opacity = String(
            Math.max(0, 1 - (t - CLICK_AT - 380) / 300),
          )
        }
        if (t < CLICK_AT + POSE_AT) requestAnimationFrame(frame)
        else resolve({ clickAt: t0 + CLICK_AT, cueStart: t0 })
      }
      requestAnimationFrame(frame)
    })
})
await page.waitForSelector('#gift[data-box3d="true"]', { timeout: 60000 })
log('box3d ready')
const client = await context.newCDPSession(page)
await client.send('Animation.enable')
await client.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW })
await page.emulateMedia({ reducedMotion: 'no-preference' })
await page.evaluate(() => window.dispatchEvent(new Event('resize')))
await page.waitForTimeout(500)

const frames = []
let frameNo = 0
let writes = Promise.resolve()
client.on('Page.screencastFrame', (frame) => {
  const at = Date.now()
  frameNo += 1
  const file = join(shotsDir, `f-${String(frameNo).padStart(5, '0')}.jpg`)
  frames.push({ at, file })
  writes = writes.then(() => writeFile(file, Buffer.from(frame.data, 'base64')))
  client
    .send('Page.screencastFrameAck', { sessionId: frame.sessionId })
    .catch(() => {})
})
await client.send('Page.startScreencast', {
  format: 'jpeg',
  quality: 92,
  maxWidth: 1920,
  maxHeight: 1080,
  everyNthFrame: 1,
})
log('screencast started')
const cue = await page.evaluate(() => window.__runGiftCue())
log('cue done', JSON.stringify(cue), 'clickAtNode', clickAt)
await page.waitForTimeout(200)
await client.send('Page.stopScreencast').catch(() => {})
await writes
await page.close()
await context.close()

frames.sort((a, b) => a.at - b.at)
log(
  'captured',
  frames.length,
  'frames',
  frames[0]?.at,
  frames[frames.length - 1]?.at,
)
const clickIdx = frames.reduce(
  (best, f, i) =>
    Math.abs(f.at - clickAt) < Math.abs(frames[best].at - clickAt) ? i : best,
  0,
)
const clickT = frames[clickIdx].at
const step = 40 * SLOW
const existing = await readdir(framesDir).catch(() => [])
for (const name of existing) {
  if (/^frame-\d{4}\.jpg$/.test(name)) await rm(join(framesDir, name))
}
await mkdir(framesDir, { recursive: true })
function nearest(target) {
  let best = frames.length - 1
  let bestDiff = Infinity
  for (let i = 0; i < frames.length; i += 1) {
    const diff = Math.abs(frames[i].at - target)
    if (diff < bestDiff) {
      bestDiff = diff
      best = i
    }
  }
  return frames[best]
}
for (let i = 0; i < 240; i += 1) {
  const target = clickT - 16 * step + i * step
  const src =
    target > frames[frames.length - 1].at
      ? frames[frames.length - 1]
      : nearest(target)
  const dest = join(framesDir, `frame-${String(i + 1).padStart(4, '0')}.jpg`)
  await copyFile(src.file, dest)
}
log('wrote 240 frames; click frame index', clickIdx, 'clickT', clickT)
await rm(shotsDir, { recursive: true, force: true })
log('done')
void browser.close().catch(() => {})
process.exit(0)
