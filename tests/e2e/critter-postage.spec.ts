import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const tag = () => Math.random().toString(36).slice(2, 8)

test('critter postage: paid tray stamp reaches a recipient and the offline gift', async ({
  page,
  browser,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const name = `Postage pal ${tag()}`

  await page.goto('/')
  await page.getByLabel('Recipient name').fill(name)
  await page
    .getByLabel('Your note')
    .fill('Thank you for the soup on the greyest Tuesday.')

  await page.getByRole('button', { name: 'Insert stamp' }).click()
  await page
    .getByRole('button', { name: 'Critter postage, paid stamp' })
    .click()
  await expect(
    page.getByRole('button', { name: /Critter postage stamp — drag/ }),
  ).toBeVisible()
  await page.keyboard.press('Escape')

  const seal = page.getByRole('button', { name: 'Seal & send · ₦200' })
  await expect(seal).toBeEnabled()
  await seal.click()

  const pay = page.getByRole('dialog', { name: 'Pay ₦200 to seal this note' })
  await expect(
    pay.getByRole('list', { name: 'What you are paying for' }),
  ).toContainText('Wax & foil stamps')
  await pay
    .getByLabel('Email for your receipt')
    .fill(`critter-${tag()}@example.com`)
  await pay.getByRole('button', { name: 'Continue to payment' }).click()

  const dialog = page.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  const url = await dialog.getByLabel('Gift link').inputValue()

  const downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('button', { name: /Download gift file/ }).click()
  const html = await readFile(await (await downloadPromise).path(), 'utf-8')
  expect(html.match(/class="sheet-stamp paper-stamp"/g)).toHaveLength(1)
  expect(html).toContain('data-luxe="true"')
  expect(html).toContain('5¢')
  // XML namespace identifiers (inline SVG, three.js createElementNS) are the
  // only allowed URLs: they are names, never fetched.
  expect(
    html
      .replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')
      .replace(/"http:\/\/www\.w3\.org\/1999\/xhtml"/g, ''),
  ).not.toMatch(/https?:\/\//i)
  await dialog.getByRole('button', { name: 'Done' }).click()

  const recipientContext = await browser.newContext()
  const recipient = await recipientContext.newPage()
  await recipient.goto(url)
  const frame = recipient.frameLocator('iframe')
  await frame
    .locator('#gift-box')
    .evaluate((element) => (element as HTMLElement).click())
  await expect(frame.locator('#gift-sheet')).toBeVisible({ timeout: 5_000 })
  await expect(frame.locator('.sheet-stamp[data-luxe="true"]')).toHaveCount(1)
  await expect(frame.locator('.sheet-stamp')).toContainText('5¢')
  await recipientContext.close()

  await page.reload()
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await expect(card).toBeVisible({ timeout: 10_000 })
  await card.getByRole('button', { name: 'Toss' }).click()
  await page.getByRole('button', { name: 'Dismiss and delete now' }).click()
  await page.waitForTimeout(800)
  expect(errors).toEqual([])
})
