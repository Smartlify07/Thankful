import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

const stamp = () => Math.random().toString(36).slice(2, 8)

function trackErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

async function makePng(page: Page, color: string): Promise<Buffer> {
  const dataUrl = await page.evaluate((fill) => {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 200
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, 320, 200)
    ctx.fillStyle = '#FFD34E'
    ctx.fillRect(24, 24, 120, 80)
    return canvas.toDataURL('image/png')
  }, color)
  return Buffer.from(dataUrl.split(',')[1] ?? '', 'base64')
}

async function paperPoint(page: Page, x: number, y: number): Promise<void> {
  await page.locator('[data-paper-face]').click({ position: { x, y } })
}

type PaperMetrics = {
  ratio: number
  stampX: number
  stampY: number
  stampWidth: number
  photoX: number
  photoY: number
  photoWidth: number
}

/** Reads paper + decor geometry from the currently mounted sheet. */
async function readSheetMetrics(locator: Locator): Promise<PaperMetrics> {
  return locator.evaluate((root: HTMLElement): PaperMetrics => {
    const sheet = root.matches('.paper-face')
      ? root
      : root.querySelector<HTMLElement>('.paper-face')
    if (!sheet) throw new Error('paper face not found')
    const stampEl = sheet.querySelector<HTMLElement>('.paper-stamp')
    const photoEl = sheet.querySelector<HTMLElement>('.paper-photo')
    if (!stampEl || !photoEl) throw new Error('decor not found')
    const rel = (el: HTMLElement) => {
      const parent = el.offsetParent as HTMLElement | null
      if (!parent) throw new Error('decor parent missing')
      return {
        x: el.offsetLeft / parent.clientWidth,
        y: el.offsetTop / parent.clientHeight,
        width: el.offsetWidth / sheet.clientWidth,
      }
    }
    const s = rel(stampEl)
    const p = rel(photoEl)
    return {
      ratio: sheet.clientHeight / sheet.clientWidth,
      stampX: s.x,
      stampY: s.y,
      stampWidth: s.width,
      photoX: p.x,
      photoY: p.y,
      photoWidth: p.width,
    }
  })
}

test('the opened gift uses the same paper so stamps and photos keep their positions', async ({
  page,
  browser,
}) => {
  const errors = trackErrors(page)
  const name = `Paper match ${stamp()}`
  const body =
    'Thank you for the soup on the greyest Tuesday.\n' +
    '\n' +
    'You made a hard week feel lighter, and I hope this little note makes you smile today.'

  await page.goto('/')
  await page.getByLabel('Recipient name').fill(name)
  await page.getByLabel('Your note').fill(body)
  await page.getByLabel('Your name').fill('Obinna')

  await page.getByRole('button', { name: 'Heart ink stamp' }).click()
  await paperPoint(page, 170, 210)

  await page.locator('input[type=file]').setInputFiles({
    name: 'snapshot.png',
    mimeType: 'image/png',
    buffer: await makePng(page, '#2F55E8'),
  })
  await expect(page.getByRole('group', { name: /^Photo 1/ })).toBeVisible({
    timeout: 10_000,
  })
  await page.evaluate(() => document.fonts.ready)
  await expect(page.getByText('Saved on this device')).toBeVisible({
    timeout: 10_000,
  })

  const composer = await readSheetMetrics(page.locator('[data-paper-face]'))

  await page.getByRole('button', { name: 'Seal & send · ₦500' }).click()
  const sheet = page.getByRole('dialog', {
    name: 'Pay ₦500 to seal this note',
  })
  await sheet
    .getByLabel('Email for your receipt')
    .fill(`paper-${stamp()}@example.com`)
  await sheet.getByRole('button', { name: 'Continue to payment' }).click()

  const dialog = page.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  const url = await dialog.getByLabel('Gift link').inputValue()
  const downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('button', { name: /Download gift file/ }).click()
  const html = await readFile(await (await downloadPromise).path(), 'utf-8')
  await dialog.getByRole('button', { name: 'Done' }).click()

  // Offline file + share link both carry the composer paper classes.
  expect(html).toContain('class="sheet paper-face paper-ruled"')
  expect(html).toContain('class="paper-tape"')

  const recipientContext = await browser.newContext()
  const recipient = await recipientContext.newPage()
  await recipient.goto(url)
  const frame = recipient.frameLocator('iframe')
  await frame
    .locator('#gift-box')
    .evaluate((element) => (element as HTMLElement).click())
  await expect(frame.locator('#gift-sheet')).toBeVisible({ timeout: 5_000 })
  await expect(frame.locator('.sheet-stamp')).toHaveCount(1)
  await expect(frame.locator('.sheet-photo')).toHaveCount(1)
  await frame.locator('body').evaluate(() => document.fonts.ready)
  const recipientMetrics = await readSheetMetrics(frame.locator('#gift-sheet'))
  await recipientContext.close()

  // Same paper proportions (same wrapping/min-height/paddings) …
  expect(Math.abs(recipientMetrics.ratio - composer.ratio)).toBeLessThan(0.03)
  // … so stamps and photos sit at the same fractions of the sheet.
  expect(Math.abs(recipientMetrics.stampX - composer.stampX)).toBeLessThan(0.01)
  expect(Math.abs(recipientMetrics.stampY - composer.stampY)).toBeLessThan(0.01)
  expect(Math.abs(recipientMetrics.photoX - composer.photoX)).toBeLessThan(0.01)
  expect(Math.abs(recipientMetrics.photoY - composer.photoY)).toBeLessThan(0.01)
  expect(
    Math.abs(recipientMetrics.photoWidth - composer.photoWidth),
  ).toBeLessThan(0.01)
  expect(
    Math.abs(recipientMetrics.stampWidth - composer.stampWidth),
  ).toBeLessThan(0.03)

  // Clean up the server row.
  await page.reload()
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await expect(card).toBeVisible({ timeout: 10_000 })
  await card.getByRole('button', { name: 'Toss' }).click()
  await page.getByRole('button', { name: 'Dismiss and delete now' }).click()
  await page.waitForTimeout(600)
  expect(errors).toEqual([])
})
