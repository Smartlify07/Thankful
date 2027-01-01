import { chromium } from '@playwright/test'
import { mkdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const outDir = join(root, 'launch-video', 'assets', 'clips')
const rawDir = join(outDir, '_raw')
await rm(rawDir, { recursive: true, force: true })
await mkdir(rawDir, { recursive: true })

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=swiftshader'],
})

const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
  recordVideo: { dir: rawDir, size: { width: 1920, height: 1080 } },
})

const page = await context.newPage()
page.on('console', (msg) => {
  if (msg.type() === 'error') console.log('[console.error]', msg.text())
})

const giftUrl = pathToFileURL(join(root, 'launch-video', 'assets', 'gift', 'gift-ada.html')).href
await page.goto(giftUrl, { waitUntil: 'load' })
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
      const t0 = performance.now()
      let clicked = false
      function frame(now) {
        const t = now - t0
        cursor.style.opacity = '1'
        const p = Math.min(1, Math.max(0, t / MOVE_MS))
        const e = 1 - Math.pow(1 - p, 3)
        const x = CURSOR_START[0] + (TARGET[0] - CURSOR_START[0]) * e
        const y = CURSOR_START[1] + (TARGET[1] - CURSOR_START[1]) * e - Math.sin(e * Math.PI) * 26
        const press = t > CLICK_AT - 80 && t < CLICK_AT + 150 ? 0.86 : 1
        cursor.style.transform = `translate(${x}px, ${y}px) scale(${press})`
        const rp = Math.min(1, Math.max(0, (t - CLICK_AT) / 520))
        ripple.style.transform = `translate(${TARGET[0]}px, ${TARGET[1]}px) scale(${0.3 + rp * 1.5})`
        ripple.style.opacity = String(rp > 0 && rp < 1 ? (1 - rp) * 0.9 : 0)
        if (t >= CLICK_AT && !clicked) {
          clicked = true
          document.getElementById('gift-box').click()
        }
        if (t > CLICK_AT + 380) {
          cursor.style.opacity = String(Math.max(0, 1 - (t - CLICK_AT - 380) / 300))
        }
        if (t < CLICK_AT + 9200) requestAnimationFrame(frame)
        else resolve({ clickAt: t0 + CLICK_AT, cueStart: t0 })
      }
      requestAnimationFrame(frame)
    })
})

await page.waitForSelector('#gift[data-box3d="true"]', { timeout: 60000 })
await page.waitForTimeout(600)
console.log('scene ready', Date.now())
const cue = await page.evaluate(() => window.__runGiftCue())
console.log('cue done', JSON.stringify(cue), Date.now())
await page.waitForTimeout(150)

const video = page.video()
await context.close()
await browser.close()
const rawPath = await video.path()
const target = join(outDir, 'gift-open-raw.webm')
await rm(target, { force: true })
await rename(rawPath, target)
console.log('saved', target)
