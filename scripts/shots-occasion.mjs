// Captures 1440 and 390 screenshots of the occasion-box flow into an output dir.
//
//   PAYSTACK_MOCK=1 node scripts/e2e-server.mjs        (terminal 1, port 4311)
//   node scripts/shots-occasion.mjs http://localhost:4311 ../design/shots/batch-4
//
// The sender pays with the simulated Paystack and the script tosses the notes
// it created at the end of each pass, so the shelf is left tidy.
import { mkdir } from 'node:fs/promises'
import { chromium, devices } from '@playwright/test'

const BASE = process.argv[2] || 'http://localhost:4311'
const OUT = process.argv[3] || '../design/shots/batch-4'
const KITS = ['Birthday', 'Wedding', 'Graduation', 'New baby']
const NOTE_TEXT =
  'Thank you for the soup on the greyest Tuesday. You made the week lighter.'
const slug = (value) => value.toLowerCase().replace(/\s+/g, '-')
const stamp = () => Math.random().toString(36).slice(2, 8)

await mkdir(OUT, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium' })

async function capture(label, contextOptions, viewport) {
  const context = await browser.newContext(contextOptions)
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.getByLabel('Recipient name').fill('Ada')
  await page.getByLabel('Your note').fill(NOTE_TEXT)
  await page.getByRole('button', { name: /^Birthday box/ }).click()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  await page.screenshot({ path: `${OUT}/desk-birthday-${label}.png`, fullPage: true })
  console.log(`${label} desk overflow px: ${overflow}`)

  // The one email field (Paystack requires one); then close without paying.
  await page.getByRole('button', { name: 'Seal & send · ₦500' }).click()
  const sheet = page.getByRole('dialog', { name: 'Pay ₦500 for the Birthday box' })
  await sheet.waitFor()
  await page.screenshot({ path: `${OUT}/checkout-sheet-${label}.png` })
  await sheet.getByRole('button', { name: 'Not now' }).click()

  for (const kit of KITS) {
    await page.getByRole('button', { name: new RegExp(`^${kit} box`) }).click()
    await page.getByRole('button', { name: 'Seal & send · ₦500' }).click()
    // First payment shows the email sheet; later ones remember the email and
    // head straight to the simulated Paystack.
    const checkout = page.getByRole('dialog', { name: /^Pay ₦500/ })
    const sheetShown = await checkout
      .waitFor({ state: 'visible', timeout: 1_500 })
      .then(() => true)
      .catch(() => false)
    if (sheetShown) {
      await checkout.getByLabel('Email for your receipt').fill(`shots-${stamp()}@example.com`)
      await checkout.getByRole('button', { name: 'Continue to payment' }).click()
    }
    const sealed = page.getByRole('dialog', { name: /^Sealed for/ })
    await sealed.waitFor({ timeout: 20_000 })
    const url = await sealed.getByLabel('Gift link').inputValue()
    await sealed.getByRole('button', { name: 'Done' }).click()

    const readerContext = await browser.newContext({
      viewport,
      deviceScaleFactor: 1,
      isMobile: label === '390',
      hasTouch: label === '390',
    })
    const reader = await readerContext.newPage()
    reader.on('pageerror', (error) => errors.push(`reader: ${error.message}`))
    reader.on('console', (message) => {
      if (message.type() === 'error') errors.push(`reader: ${message.text()}`)
    })
    await reader.goto(url, { waitUntil: 'networkidle' })
    const frame = reader.frameLocator('iframe')
    await frame.locator('#gift-box').waitFor()
    const giftOverflow = await reader.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    await reader.screenshot({ path: `${OUT}/gift-${slug(kit)}-${label}-closed.png` })
    await frame.locator('#gift-box').evaluate((element) => element.click())
    await frame.locator('#gift-sheet').waitFor({ state: 'visible' })
    await reader.waitForTimeout(900)
    await reader.screenshot({ path: `${OUT}/gift-${slug(kit)}-${label}-open.png` })
    await readerContext.close()
    console.log(`${label} ${slug(kit)} gift overflow px: ${giftOverflow}`)

    // Sealing resets the sheet; write the next note for the next kit.
    await page.getByLabel('Recipient name').fill('Ada')
    await page.getByLabel('Your note').fill(NOTE_TEXT)
  }

  // Tidy up: toss the notes this pass created.
  await page.goto(BASE, { waitUntil: 'networkidle' })
  for (let index = 0; index < KITS.length; index += 1) {
    const toss = page.locator('article').first().getByRole('button', { name: 'Toss' })
    if ((await toss.count()) === 0) break
    await toss.click()
    await page.getByRole('button', { name: 'Dismiss and delete now' }).click()
    await page.waitForTimeout(800)
  }
  console.log(`${label} errors: ${JSON.stringify(errors)}`)
  await context.close()
}

await capture('1440', { viewport: { width: 1440, height: 900 } }, { width: 1440, height: 900 })
await capture(
  '390',
  { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
  { width: 390, height: 844 },
)
await browser.close()
console.log(`shots written to ${OUT}`)
